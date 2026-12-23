import type { SearchCandidate } from '../../../lib/aoe4-build-order/search/optimize'
import type { SearchProgress } from '../../../lib/aoe4-build-order/search/worker-protocol'

const FLOAT = { food: 0, wood: 0, gold: 0, stone: 0 }

/** An accepted candidate with spend terms at 15:00 and 20:00 and a float penalty of 12.25; its text is `build <index>`. */
export function acceptedEntry(index: number, point: Record<string, number>, score: number, ages: { age: number; reachedAt: number | null }[] = []): SearchProgress['best'][number] {
    const candidate: SearchCandidate = {
        index,
        point,
        phase: 'sweep',
        improved: false,
        breakdown: {
            score,
            rejection: null,
            spendTerms: [
                { at: 900, spent: 120.5 },
                { at: 1200, spent: 480 },
            ],
            floatAverages: FLOAT,
            floatPenalty: 12.25,
            endFloat: FLOAT,
            ages,
        },
    }
    return { candidate, text: `build ${index}`, lineMap: [1] }
}
