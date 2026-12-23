import { BUILD_SET_LIST_MAX_SCANNED, type BuildSetListResponse, type BuildSetSummary } from '../../../lib/aoe4-build-order/build-set-list'
import { CIV_NAMES } from '../../../lib/aoe4-build-order/model'

export const MISSING_BUILD = 'missing build'
export const TRUNCATED_NOTE = `Only the newest ${BUILD_SET_LIST_MAX_SCANNED} sets are searched.`
export const NO_MATCH_TEXT = 'No sets match'

export type BrowseOpenOutcome = 'opened' | 'declined' | 'not-found' | 'failed' | 'aborted'

export interface ListedPages {
    rows: readonly BuildSetSummary[]
    nextCursor: string | null
    truncated: boolean
}

export const NO_PAGES: ListedPages = { rows: [], nextCursor: null, truncated: false }

// A response to a request with a cursor continues the list; one without starts it again, so the pages of
// different names or civs never mix.
export function applyPage(pages: ListedPages, response: BuildSetListResponse, requestedCursor: string | undefined): ListedPages {
    const kept = requestedCursor === undefined ? [] : pages.rows
    const known = new Set(kept.map((row) => row.id))
    const added = response.sets.filter((row) => !known.has(row.id))
    return { rows: [...kept, ...added], nextCursor: response.nextCursor, truncated: response.truncated }
}

export function visibleRows(rows: readonly BuildSetSummary[], mySetIds: ReadonlySet<string>): BuildSetSummary[] {
    return rows.filter((row) => !mySetIds.has(row.id))
}

export const memberLabel = (name: string | null): string => name ?? MISSING_BUILD

export const civLabels = (civs: BuildSetSummary['civs']): string => civs.map((civ) => CIV_NAMES[civ]).join(', ')

export interface BrowseView {
    shownCount: number
    nextCursor: string | null
    truncated: boolean
    inFlight: boolean
    failure: { status: number | 'network'; message: string | null } | null
}

export interface BrowseNotices {
    more: boolean
    empty: boolean
    truncated: boolean
    error: { text: string; retry: boolean } | null
}

const LOAD_FAILED = 'The sets could not be loaded.'

export function browseNotices(view: BrowseView): BrowseNotices {
    const { failure } = view
    const rateLimited = failure?.status === 429
    return {
        more: view.nextCursor !== null,
        empty: view.shownCount === 0 && view.nextCursor === null && !view.inFlight && failure === null,
        truncated: view.truncated,
        error: failure === null ? null : { text: rateLimited ? (failure.message ?? LOAD_FAILED) : LOAD_FAILED, retry: !rateLimited },
    }
}

const OPEN_MESSAGES: Partial<Record<BrowseOpenOutcome, string>> = {
    'not-found': 'That set was not found.',
    failed: 'That set could not be loaded.',
}

export const openMessage = (outcome: BrowseOpenOutcome): string | null => OPEN_MESSAGES[outcome] ?? null
