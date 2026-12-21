// Usage: node data/aoe4-build-order/refresh-snapshot.mjs <commit-sha> <patch> <patch-source-url>
// Writes aoe4world/<civ>.json for every civ in CIV_CODES from aoe4world/data at <commit-sha>, all with
// one source block. Not imported by the app.
// Exit codes: 0 written, 1 usage error, a civ with no entries, or an entry of a civ in CIV_CODES with a cost
// key outside SNAPSHOT_COST_KEYS (one stderr line per key). On a 1 no file is written.
import { writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'
import { CIV_CODES, KINDS, REPO, filterCiv, getJson, rawKindUrl, unknownCostKeys } from './snapshot-source.mjs'

const DEFAULT_OUT_DIR = join(dirname(fileURLToPath(import.meta.url)), 'aoe4world')
const USAGE = 'usage: refresh-snapshot.mjs <40-char commit sha> <patch> <patch-source-url>'

function problems(snapshots) {
    return Object.entries(snapshots).flatMap(([civ, snapshot]) => {
        const unknown = unknownCostKeys(snapshot).map(
            ({ kind, id, key }) => `unknown cost key ${key} on ${civ} ${kind} ${id}`,
        )
        const empty = KINDS.every((kind) => snapshot[kind].length === 0)
        return empty ? [...unknown, `no entries for civ "${CIV_CODES[civ]}"`] : unknown
    })
}

/** Returns `{ code, stdout, stderr }`, line arrays for the caller to print; writes into `outDir` only when `code` is 0. */
export async function refreshSnapshot(args, fetchImpl = fetch, outDir = DEFAULT_OUT_DIR) {
    const [commit, patch, patchSource] = args
    if (!/^[0-9a-f]{40}$/.test(commit ?? '') || !patch || !patchSource?.startsWith('http')) {
        return { code: 1, stdout: [], stderr: [USAGE] }
    }
    const { commit: meta } = await getJson(`https://api.github.com/repos/${REPO}/commits/${commit}`, fetchImpl)
    const source = {
        repo: REPO,
        commit,
        committedAt: meta.committer.date,
        fetchedAt: new Date().toISOString(),
        patch,
        patchSource,
    }
    const upstream = {}
    for (const kind of KINDS) {
        upstream[kind] = (await getJson(rawKindUrl(commit, kind), fetchImpl)).data
    }
    const snapshots = Object.fromEntries(
        Object.entries(CIV_CODES).map(([civ, code]) => [
            civ,
            { source, ...Object.fromEntries(KINDS.map((kind) => [kind, filterCiv(upstream[kind], code)])) },
        ]),
    )
    const found = problems(snapshots)
    if (found.length > 0) {
        return { code: 1, stdout: [], stderr: found }
    }
    const stdout = []
    for (const [civ, snapshot] of Object.entries(snapshots)) {
        const out = join(outDir, `${civ}.json`)
        writeFileSync(out, JSON.stringify(snapshot, null, 2) + '\n')
        stdout.push(`wrote ${out}: ${KINDS.map((kind) => `${snapshot[kind].length} ${kind}`).join(', ')}`)
    }
    return { code: 0, stdout, stderr: [] }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
    const { code, stdout, stderr } = await refreshSnapshot(process.argv.slice(2))
    stdout.forEach((line) => console.log(line))
    stderr.forEach((line) => console.error(line))
    process.exitCode = code
}
