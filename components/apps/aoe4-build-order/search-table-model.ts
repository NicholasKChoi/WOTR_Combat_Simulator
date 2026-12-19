import { formatMinSec } from '../../../lib/aoe4-build-order/format-time'
import type { SearchForm } from '../../../lib/aoe4-build-order/search/template-form'
import type { SearchProgress } from '../../../lib/aoe4-build-order/search/worker-protocol'

export type SearchStop = 'budget' | 'exhausted' | 'stopped'

export interface SearchTableRow {
    rank: number
    holes: { name: string; value: number }[]
    score: number
    spend: { header: string; spent: number }[]
    floatPenalty: number
    ages: { header: string; time: string }[]
    text: string
}

export interface SearchTableModel {
    summary: string
    stopReason: string | null
    rejections: { kind: string; count: number; text: string }[]
    emptyText: string | null
    rows: SearchTableRow[]
}

export const NO_CANDIDATE_TEXT = 'No candidate met the constraints yet.'

const STOP_TEXT: Record<SearchStop, string> = {
    budget: 'Stopped: the budget was used up.',
    exhausted: 'Stopped: every point was tried.',
    stopped: 'Stopped before the budget was used up.',
}

const REJECTION_NAMES = { invalid: 'invalid build', age: 'age reached too late', stall: 'stalled step' } as const

const NOT_REACHED = 'not reached'

function rowOf(entry: SearchProgress['best'][number], index: number, form: SearchForm): SearchTableRow {
    const { candidate, text } = entry
    const { breakdown } = candidate
    return {
        rank: index + 1,
        holes: Object.entries(candidate.point).map(([name, value]) => ({ name, value })),
        score: breakdown.score ?? 0,
        spend: breakdown.spendTerms.map(({ at, spent }) => ({ header: `${form.category} spent by ${formatMinSec(at)}`, spent })),
        floatPenalty: breakdown.floatPenalty,
        ages: breakdown.ages.map(({ age, reachedAt }) => ({ header: `Age ${age} reached`, time: reachedAt === null ? NOT_REACHED : formatMinSec(reachedAt) })),
        text,
    }
}

/** What the best-so-far table shows; `form` is the copy taken when the run started, never the live form. */
export function searchTableModel(progress: SearchProgress, form: SearchForm, stoppedBy: SearchStop | undefined): SearchTableModel {
    const rows = progress.best.map((entry, index) => rowOf(entry, index, form))
    return {
        summary: progress.budget === 0 ? `Evaluated ${progress.evaluated}` : `Evaluated ${progress.evaluated} of ${progress.budget}`,
        stopReason: stoppedBy === undefined ? null : STOP_TEXT[stoppedBy],
        rejections: progress.rejected.map(({ kind, count }) => ({ kind, count, text: `${REJECTION_NAMES[kind]}: ${count}` })),
        emptyText: rows.length === 0 ? NO_CANDIDATE_TEXT : null,
        rows,
    }
}
