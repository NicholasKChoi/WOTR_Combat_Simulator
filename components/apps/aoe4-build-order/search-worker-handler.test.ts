import { beforeEach, describe, expect, it, vi } from 'vitest'
import { holeScores } from '../../../lib/aoe4-build-order/search/hole-scores'
import { searchBuilds } from '../../../lib/aoe4-build-order/search/optimize'
import type { SearchCandidate } from '../../../lib/aoe4-build-order/search/optimize'
import { expandSearchTemplate, parseSearchTemplate } from '../../../lib/aoe4-build-order/search/template'
import { templateOf } from '../../../lib/aoe4-build-order/search/test-helpers'
import { BEST_ROWS, SEARCH_PROGRESS_INTERVAL } from '../../../lib/aoe4-build-order/search/worker-protocol'
import type { SearchWorkerMessage } from '../../../lib/aoe4-build-order/search/worker-protocol'
import type { CivId } from '../../../lib/aoe4-build-order/model'
import { ABBASID, ENGLISH } from '../../../lib/aoe4-build-order/test-helpers'
import { handleSearchStart } from './search-worker-handler'

const engine = vi.hoisted(() => ({ calls: 0, throwAt: 0, thrown: undefined as unknown }))

vi.mock('../../../lib/aoe4-build-order/simulate', async (importOriginal) => {
    const actual = await importOriginal<typeof import('../../../lib/aoe4-build-order/simulate')>()
    return {
        ...actual,
        simulateBuildOrder: (...args: Parameters<typeof actual.simulateBuildOrder>) => {
            engine.calls += 1
            if (engine.calls === engine.throwAt) throw engine.thrown
            return actual.simulateBuildOrder(...args)
        },
    }
})

beforeEach(() => {
    engine.calls = 0
    engine.throwAt = 0
})

const RUN_ID = 41

// Scores 100 for A = 0..2 and 50 more per house after that; B changes nothing, so every score occurs at least twice
// and the grid (15 x 2 points) holds 30 accepted candidates.
const HOUSES = ['#search hole A 0..14', '#search hole B 0..1', '#search duration 5:00', '#search score buildings at 5:00', '#search float weight 0 from 0:00 to 5:00', 'start -> wood', '#repeat A + 0 * B', 'build house from wood then wood', '#end']
const withBudget = (lines: string[], budget: number) => [...lines, `#search budget ${budget}`].join('\n')

// 12 x 5 points: A = 1..2 at T = 150 are accepted, the other T = 150 points stall, the later landmark times miss the Feudal deadline.
const FEUDAL = [
    '#search hole A 1..12',
    '#search hole T 150,200,240,300,400',
    '#search duration 8:00',
    '#search score buildings at 8:00',
    '#search float weight 0 from 0:00 to 8:00',
    '#search age 2 by 5:00',
    'start -> sheep',
    'at 6 vils rally capital-town-center -> gold',
    'at 7 vils build mining-camp from gold then gold',
    'at 10 vils rally capital-town-center -> sheep',
    '@{T} build council-hall with 3 from sheep then sheep',
    '#repeat A',
    'build house from sheep then sheep',
    '#end',
]

// The first call is the handler's start; later calls return the next time, then the last one again.
function clockOf(times: number[]): () => number {
    let next = 0
    return () => times[Math.min(next++, times.length - 1)]
}

const steppedClock = (step: number) => clockOf(Array.from({ length: 100 }, (_, index) => 5000 + index * step))

interface Run {
    messages: SearchWorkerMessage[]
    // Each message as it was when posted.
    atPost: SearchWorkerMessage[]
    // The civ of each data load.
    loads: CivId[]
}

function run(text: string, now: () => number = steppedClock(SEARCH_PROGRESS_INTERVAL)): Run {
    const messages: SearchWorkerMessage[] = []
    const atPost: SearchWorkerMessage[] = []
    const loads: CivId[] = []
    handleSearchStart({ type: 'start', runId: RUN_ID, templateText: text }, {
        post: (message) => {
            messages.push(message)
            atPost.push(structuredClone(message))
        },
        data: (civ) => {
            loads.push(civ)
            return civ === 'abbasid' ? ABBASID : ENGLISH
        },
        now,
    })
    return { messages, atPost, loads }
}

function done(messages: SearchWorkerMessage[]): Extract<SearchWorkerMessage, { type: 'done' }> {
    const last = messages.at(-1)
    if (last?.type !== 'done') throw new Error(`run did not end with done: ${JSON.stringify(messages.map((message) => message.type))}`)
    return last
}

const types = (messages: SearchWorkerMessage[]) => messages.map((message) => message.type)

describe('handleSearchStart issues', () => {
    it('posts one issues message and nothing else for a template with issues', () => {
        const text = '#search duration 5:00\nstart -> wood'
        const parsed = parseSearchTemplate(text, ENGLISH)
        expect(parsed.ok).toBe(false)
        const { messages } = run(text)
        expect(messages).toStrictEqual([{ type: 'issues', runId: RUN_ID, issues: parsed.ok ? [] : parsed.issues }])
    })
})

describe('handleSearchStart finish', () => {
    it.each([
        ['budget', 'a budget smaller than the number of points', 6],
        ['exhausted', 'fewer points than the budget', 100],
    ] as const)('ends with progress then done stopped by %s for %s', (stoppedBy, _label, budget) => {
        const { messages } = run(withBudget(HOUSES, budget))
        const finish = done(messages)
        const last = messages.at(-2)
        expect(finish.stoppedBy).toBe(stoppedBy)
        expect(last?.type === 'progress' ? last.progress : null).toBe(finish.progress)
        expect(finish.progress.evaluated).toBe(stoppedBy === 'budget' ? budget : 30)
        expect(finish.progress.budget).toBe(budget)
        expect(messages.map((message) => message.runId)).toStrictEqual(messages.map(() => RUN_ID))
    })
})

describe('handleSearchStart data', () => {
    const civText = (line: string) => withBudget([line, ...HOUSES], 6)

    it.each<[string, string, CivId]>([
        ['civ: abbasid', civText('civ: abbasid'), 'abbasid'],
        ['no civ line', withBudget(HOUSES, 6), 'english'],
        ['an unknown civ id', civText('civ: french'), 'english'],
    ])('loads the data of the template civ for a template with %s', (_label, text, civ) => {
        expect(run(text).loads).toStrictEqual([civ])
    })

    it('finishes an Abbasid template on the Abbasid data with candidates whose best text starts with the civ line', () => {
        const { messages } = run(civText('civ: abbasid'))
        expect(types(messages).at(-1)).toBe('done')
        const { best } = done(messages).progress
        expect(best.length).toBeGreaterThan(0)
        expect(best[0].text).toMatch(/^civ: abbasid\nstart /)
    })
})

describe('handleSearchStart throttle', () => {
    const progressCount = (messages: SearchWorkerMessage[]) => types(messages).filter((type) => type === 'progress').length
    const CANDIDATES = 6
    const gap = (first: number) => clockOf([5000, 5000 + first])

    it.each([
        ['posts only the final progress when the clock never advances', () => 5000, 1],
        ['posts one progress per candidate plus the final one when each candidate is a full interval apart', steppedClock(SEARCH_PROGRESS_INTERVAL), CANDIDATES + 1],
        ['posts on a gap of exactly the interval', gap(SEARCH_PROGRESS_INTERVAL), 2],
        ['does not post on a gap one millisecond shorter', gap(SEARCH_PROGRESS_INTERVAL - 1), 1],
        ['measures the first gap from the handler start, not from zero', clockOf([5000, 5000 + SEARCH_PROGRESS_INTERVAL - 1, 5000 + SEARCH_PROGRESS_INTERVAL - 1]), 1],
        ['measures each gap from the previous post', steppedClock(SEARCH_PROGRESS_INTERVAL * 0.6), CANDIDATES / 2 + 1],
    ])('%s', (_label, now, posts) => {
        const { messages } = run(withBudget(HOUSES, CANDIDATES), now)
        expect(done(messages).progress.evaluated).toBe(CANDIDATES)
        expect(progressCount(messages)).toBe(posts)
    })
})

describe('handleSearchStart best', () => {
    // The accepted candidates ranked by a stable sort on score, from the search run directly.
    function ranked(text: string): SearchCandidate[] {
        const outcome = searchBuilds(templateOf(text), ENGLISH)
        return outcome.candidates.filter((candidate) => candidate.breakdown.score !== null).sort((a, b) => (b.breakdown.score ?? 0) - (a.breakdown.score ?? 0))
    }

    it('holds the BEST_ROWS best accepted candidates, best score first, ties in evaluation order, each with its expanded text', () => {
        const text = withBudget(HOUSES, 100)
        const expected = ranked(text)
        const scores = expected.map((candidate) => candidate.breakdown.score)
        expect(expected.length).toBeGreaterThan(BEST_ROWS)
        expect(scores[BEST_ROWS - 1]).toBe(scores[BEST_ROWS - 2])
        const evaluationOrder = [...expected].sort((a, b) => a.index - b.index).map((candidate) => candidate.breakdown.score)
        expect(evaluationOrder).not.toStrictEqual(scores)

        const { best } = done(run(text).messages).progress
        expect(best.map((row) => row.candidate.index)).toStrictEqual(expected.slice(0, BEST_ROWS).map((candidate) => candidate.index))
        const template = templateOf(text)
        for (const row of best) {
            const expansion = expandSearchTemplate(template, row.candidate.point)
            expect(row.text).toBe(expansion.ok ? expansion.text : 'no text')
        }
    })

    it('posts each best row with the lineMap of its own point on every progress post and on done', () => {
        const text = withBudget(HOUSES, 100)
        const template = templateOf(text)
        const { messages } = run(text)
        const rows = messages.flatMap((message) => (message.type === 'progress' || message.type === 'done' ? message.progress.best : []))
        expect(messages.filter((message) => message.type === 'done')).toHaveLength(1)
        expect(rows.length).toBeGreaterThan(0)
        for (const row of rows) {
            const expansion = expandSearchTemplate(template, row.candidate.point)
            expect(row.lineMap).toStrictEqual(expansion.ok ? expansion.lineMap : 'no lineMap')
        }
        expect(rows.some((row) => new Set(row.lineMap).size < row.lineMap.length)).toBe(true)
    })

    it('leaves a rejected candidate out of best', () => {
        const text = withBudget(FEUDAL, 100)
        const { best } = done(run(text).messages).progress
        const all = searchBuilds(templateOf(text), ENGLISH).candidates
        expect(all.filter((candidate) => candidate.breakdown.score === null).length).toBeGreaterThan(0)
        expect(best.length).toBe(all.filter((candidate) => candidate.breakdown.score !== null).length)
        expect(best.map((row) => row.candidate.breakdown.score)).not.toContain(null)
    })
})

describe('handleSearchStart rejected', () => {
    it('counts the rejection kinds of every evaluated candidate, most common first', () => {
        const text = withBudget(FEUDAL, 100)
        const candidates = searchBuilds(templateOf(text), ENGLISH).candidates
        const counts = (kind: string) => candidates.filter((candidate) => candidate.breakdown.rejection?.kind === kind).length
        expect([counts('age'), counts('stall')].every((count) => count > 0) && counts('age') > counts('stall')).toBe(true)
        expect(candidates.length).toBe(counts('age') + counts('stall') + candidates.filter((candidate) => candidate.breakdown.score !== null).length)

        const { rejected, evaluated } = done(run(text).messages).progress
        expect(evaluated).toBe(candidates.length)
        expect(rejected).toStrictEqual([
            { kind: 'age', count: counts('age') },
            { kind: 'stall', count: counts('stall') },
        ])
    })
})

describe('handleSearchStart holeScores', () => {
    it('posts holeScores on every progress and on done, and at done they equal holeScores over the run candidates for a two-hole template', () => {
        const text = withBudget(FEUDAL, 100)
        const template = templateOf(text)
        const expected = holeScores(template, searchBuilds(template, ENGLISH).candidates)
        const bests = expected.flatMap((hole) => hole.values.map(({ best }) => best))
        expect(expected.map(({ name }) => name)).toStrictEqual(['A', 'T'])
        expect(bests).toContain(null)
        expect(bests.some((best) => best !== null)).toBe(true)

        const { messages } = run(text)
        const finish = done(messages)
        expect(finish.progress.holeScores).toStrictEqual(expected)
        const progresses = messages.flatMap((message) => (message.type === 'progress' ? [message.progress] : []))
        expect(progresses.length).toBeGreaterThan(1)
        expect(progresses.every((progress) => Array.isArray(progress.holeScores) && progress.holeScores.length === 2)).toBe(true)
    })
})

describe('handleSearchStart snapshots', () => {
    it('posts progress that later candidates do not change', () => {
        const { messages, atPost } = run(withBudget(FEUDAL, 40))
        const progresses = (list: SearchWorkerMessage[]) => list.flatMap((message) => (message.type === 'progress' ? [message.progress] : []))
        const posted = progresses(messages)
        expect(posted.length).toBe(41)
        expect(new Set(posted.map((progress) => progress.evaluated)).size).toBe(40)
        expect(posted.some((progress) => progress.best.length > 0 && progress.rejected.length > 0 && progress.evaluated < 40)).toBe(true)
        expect(posted).toStrictEqual(progresses(atPost))
    })
})

describe('handleSearchStart errors', () => {
    it.each([
        ['an Error', new Error('engine failure'), 'engine failure'],
        ['a non-Error value', 'plain text', 'plain text'],
    ])('posts the message of %s thrown mid-search and no done, keeping the earlier messages', (_label, thrown, message) => {
        engine.throwAt = 4
        engine.thrown = thrown
        const { messages } = run(withBudget(HOUSES, 10))
        expect(types(messages)).toStrictEqual(['progress', 'progress', 'progress', 'error'])
        expect(messages.at(-1)).toStrictEqual({ type: 'error', runId: RUN_ID, message })
        expect(messages.map((posted) => posted.runId)).toStrictEqual([RUN_ID, RUN_ID, RUN_ID, RUN_ID])
    })
})

describe('handleSearchStart clock independence', () => {
    it('finds the same candidates whatever the clock; the clock only changes how many progress messages are posted', () => {
        const text = withBudget(FEUDAL, 40)
        const quiet = run(text, () => 5000)
        const busy = run(text, steppedClock(SEARCH_PROGRESS_INTERVAL))
        expect(types(quiet.messages).length).not.toBe(types(busy.messages).length)
        expect(done(quiet.messages)).toStrictEqual(done(busy.messages))
    })
})
