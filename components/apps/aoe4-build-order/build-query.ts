import type { ParsedUrlQuery } from 'querystring'

import type { LibraryEntryKind } from './build-library'

export const BUILD_SET_QUERY_KEY = 's'
export const NAMED_BUILD_QUERY_KEY = 'n'
export const SAVED_BUILD_QUERY_KEY = 'b'

export type InitialBuildQuery = { kind: 'set'; id: string } | { kind: 'named'; id: string } | { kind: 'link'; id: string } | { kind: 'none' }

const BUILD_QUERY_KEYS: readonly string[] = [BUILD_SET_QUERY_KEY, NAMED_BUILD_QUERY_KEY, SAVED_BUILD_QUERY_KEY]

function firstValue(value: string | string[] | undefined): string | undefined {
    const first = Array.isArray(value) ? value[0] : value
    return first === '' ? undefined : first
}

export function initialBuildQuery(query: ParsedUrlQuery): InitialBuildQuery {
    const set = firstValue(query[BUILD_SET_QUERY_KEY])
    if (set !== undefined) return { kind: 'set', id: set }
    const named = firstValue(query[NAMED_BUILD_QUERY_KEY])
    if (named !== undefined) return { kind: 'named', id: named }
    const link = firstValue(query[SAVED_BUILD_QUERY_KEY])
    if (link !== undefined) return { kind: 'link', id: link }
    return { kind: 'none' }
}

export function nextBuildQuery(query: ParsedUrlQuery, entry: { kind: LibraryEntryKind; id: string | null }): ParsedUrlQuery {
    const next: ParsedUrlQuery = {}
    for (const [key, value] of Object.entries(query)) {
        if (!BUILD_QUERY_KEYS.includes(key) && value !== undefined) next[key] = value
    }
    if (entry.id === null) return next
    if (entry.kind === 'mine' || entry.kind === 'shared') next[NAMED_BUILD_QUERY_KEY] = entry.id
    else if (entry.kind === 'link') next[SAVED_BUILD_QUERY_KEY] = entry.id
    else if (entry.kind === 'set') next[BUILD_SET_QUERY_KEY] = entry.id
    return next
}
