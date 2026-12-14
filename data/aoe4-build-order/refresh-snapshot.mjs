// Usage: node data/aoe4-build-order/refresh-snapshot.mjs <commit-sha> <patch> <patch-source-url>
// Writes aoe4world/english.json from aoe4world/data at <commit-sha>. Not imported by the app.
// Exit codes: 0 written, 1 usage error, or an English entry has a cost key outside SNAPSHOT_COST_KEYS
// (one stderr line per key; nothing is written).
import { writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'
import { KINDS, REPO, filterEnglish, getJson, rawKindUrl, unknownCostKeys } from './snapshot-source.mjs'

const DEFAULT_OUT = join(dirname(fileURLToPath(import.meta.url)), 'aoe4world', 'english.json')
const USAGE = 'usage: refresh-snapshot.mjs <40-char commit sha> <patch> <patch-source-url>'

/** Returns `{ code, stdout, stderr }`, line arrays for the caller to print; writes `out` only when `code` is 0. */
export async function refreshSnapshot(args, fetchImpl = fetch, out = DEFAULT_OUT) {
    const [commit, patch, patchSource] = args
    if (!/^[0-9a-f]{40}$/.test(commit ?? '') || !patch || !patchSource?.startsWith('http')) {
        return { code: 1, stdout: [], stderr: [USAGE] }
    }
    const { commit: meta } = await getJson(`https://api.github.com/repos/${REPO}/commits/${commit}`, fetchImpl)
    const snapshot = {
        source: {
            repo: REPO,
            commit,
            committedAt: meta.committer.date,
            fetchedAt: new Date().toISOString(),
            patch,
            patchSource,
        },
    }
    for (const kind of KINDS) {
        const { data } = await getJson(rawKindUrl(commit, kind), fetchImpl)
        snapshot[kind] = filterEnglish(data)
    }
    const unknown = unknownCostKeys(snapshot)
    if (unknown.length > 0) {
        return {
            code: 1,
            stdout: [],
            stderr: unknown.map(({ kind, id, key }) => `unknown cost key ${key} on ${kind} ${id}`),
        }
    }
    writeFileSync(out, JSON.stringify(snapshot, null, 2) + '\n')
    return {
        code: 0,
        stdout: [`wrote ${out}: ${KINDS.map((kind) => `${snapshot[kind].length} ${kind}`).join(', ')}`],
        stderr: [],
    }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
    const { code, stdout, stderr } = await refreshSnapshot(process.argv.slice(2))
    stdout.forEach((line) => console.log(line))
    stderr.forEach((line) => console.error(line))
    process.exitCode = code
}
