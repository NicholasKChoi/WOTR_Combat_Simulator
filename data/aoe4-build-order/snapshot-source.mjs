// Upstream source of the civ snapshots, shared by refresh-snapshot.mjs and check-freshness.mjs,
// and the list of cost keys a snapshot entry may carry (the data test uses it too).
// Not imported by the app. Importing it has no side effects.

export const REPO = 'aoe4world/data'
export const KINDS = ['units', 'buildings', 'technologies', 'upgrades']
// Keys equal CIV_IDS in lib/aoe4-build-order/model.ts (a unit test checks it; this script cannot import a .ts file).
export const CIV_CODES = { english: 'en', abbasid: 'ab' }
export const SNAPSHOT_COST_KEYS = ['food', 'wood', 'gold', 'stone', 'total', 'popcap', 'time']

/** `[{ kind, id, key }]` for every cost key outside SNAPSHOT_COST_KEYS, in kind, entry, then key order. */
export function unknownCostKeys(snapshotLike) {
    return KINDS.flatMap((kind) =>
        snapshotLike[kind].flatMap((entry) =>
            Object.keys(entry.costs ?? {})
                .filter((key) => !SNAPSHOT_COST_KEYS.includes(key))
                .map((key) => ({ kind, id: entry.id, key })),
        ),
    )
}

export function filterCiv(entries, code) {
    return entries.filter((entry) => entry.civs.includes(code))
}

export async function getJson(url, fetchImpl = fetch) {
    const headers = { 'User-Agent': 'aoe4-snapshot' }
    if (process.env.GITHUB_TOKEN && url.startsWith('https://api.github.com/')) {
        headers.Authorization = `Bearer ${process.env.GITHUB_TOKEN}`
    }
    const response = await fetchImpl(url, { headers })
    if (!response.ok) {
        throw new Error(`${url}: HTTP ${response.status}`)
    }
    return response.json()
}

export function rawKindUrl(commit, kind) {
    return `https://raw.githubusercontent.com/${REPO}/${commit}/${kind}/all.json`
}
