// Usage: node data/aoe4-build-order/check-freshness.mjs
// Compares every aoe4world/<civ>.json with the latest commit of its upstream repo. Read-only.
// Exit codes, the worst over the civs: 0 fresh, 1 stale, 2 upstream unreachable or answering with an error.
import { readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { isDeepStrictEqual } from 'node:util'
import { fileURLToPath, pathToFileURL } from 'node:url'
import { CIV_CODES, KINDS, filterCiv, getJson, rawKindUrl } from './snapshot-source.mjs'

export const EXIT_FRESH = 0
export const EXIT_STALE = 1
export const EXIT_UNREACHABLE = 2

const idsOf = (entries) => entries.map((entry) => entry.id)

function diffKind(kind, committed, upstream) {
    if (isDeepStrictEqual(committed, upstream)) {
        return null
    }
    const committedById = new Map(committed.map((entry) => [entry.id, entry]))
    const upstreamById = new Map(upstream.map((entry) => [entry.id, entry]))
    const added = idsOf(upstream).filter((id) => !committedById.has(id))
    const removed = idsOf(committed).filter((id) => !upstreamById.has(id))
    const changed = idsOf(upstream).filter(
        (id) => committedById.has(id) && !isDeepStrictEqual(committedById.get(id), upstreamById.get(id)),
    )
    return { kind, committedCount: committed.length, upstreamCount: upstream.length, added, removed, changed }
}

/** Stale means a kind's entries of the snapshot's civ differ in content or order; `source` and commit shas are ignored. */
export function compareSnapshot(snapshot, upstream) {
    const differing = KINDS.map((kind) => diffKind(kind, snapshot[kind], upstream[kind])).filter(Boolean)
    return { stale: differing.length > 0, differing }
}

function describeDiff({ kind, committedCount, upstreamCount, added, removed, changed }) {
    const parts = [`${committedCount} committed, ${upstreamCount} upstream`]
    if (added.length) parts.push(`added: ${added.join(', ')}`)
    if (removed.length) parts.push(`removed: ${removed.join(', ')}`)
    if (changed.length) parts.push(`changed: ${changed.join(', ')}`)
    if (!added.length && !removed.length && !changed.length) parts.push('same entries in a different order')
    return `  ${kind}: ${parts.join('; ')}`
}

/** `snapshots` is keyed by civ id. Returns `{ code, message }`; never throws and never writes. */
export async function checkFreshness(snapshots, fetchImpl = fetch) {
    const civs = Object.keys(snapshots)
    const { repo } = snapshots[civs[0]].source
    let latest
    const raw = {}
    try {
        const head = await getJson(`https://api.github.com/repos/${repo}/commits/HEAD`, fetchImpl)
        latest = head.sha
        for (const kind of KINDS) {
            raw[kind] = (await getJson(rawKindUrl(latest, kind), fetchImpl)).data
        }
    } catch (error) {
        return { code: EXIT_UNREACHABLE, message: `Could not check ${repo} for updates: ${error.message}` }
    }
    const lines = []
    for (const civ of civs) {
        const upstream = Object.fromEntries(KINDS.map((kind) => [kind, filterCiv(raw[kind], CIV_CODES[civ])]))
        const { stale, differing } = compareSnapshot(snapshots[civ], upstream)
        if (stale) {
            lines.push(
                `Snapshot is stale: ${civ} entries at ${snapshots[civ].source.commit} differ from ${repo} at ${latest}.`,
                ...differing.map(describeDiff),
            )
        }
    }
    if (lines.length === 0) {
        const pinned = civs.map((civ) => `${civ} at ${snapshots[civ].source.commit}`).join(', ')
        return { code: EXIT_FRESH, message: `Snapshots are fresh: entries of ${pinned} match ${repo} at ${latest}.` }
    }
    lines.push('Refresh them with the steps under "Refreshing the snapshot" in data/aoe4-build-order/README.md.')
    return { code: EXIT_STALE, message: lines.join('\n') }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
    const dir = join(dirname(fileURLToPath(import.meta.url)), 'aoe4world')
    const snapshots = Object.fromEntries(
        Object.keys(CIV_CODES).map((civ) => [civ, JSON.parse(readFileSync(join(dir, `${civ}.json`), 'utf8'))]),
    )
    const { code, message } = await checkFreshness(snapshots)
    ;(code === EXIT_FRESH ? console.log : console.error)(message)
    process.exit(code)
}
