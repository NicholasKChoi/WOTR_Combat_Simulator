import { describe, expect, it, vi } from 'vitest'
import { ENGLISH } from '../test-helpers'
import { drawRestartPoint, searchBuilds } from './optimize'
import type { SearchCandidate, SearchOptions, SearchOutcome } from './optimize'
import { expandSearchTemplate, parseSearchTemplate } from './template'
import type { SearchPoint, SearchTemplate } from './template'

const engine = vi.hoisted(() => ({ fail: false }))

vi.mock('../simulate', async (importOriginal) => {
    const actual = await importOriginal<typeof import('../simulate')>()
    return {
        ...actual,
        simulateBuildOrder: (...args: Parameters<typeof actual.simulateBuildOrder>) => {
            if (engine.fail) throw new Error('engine failure')
            return actual.simulateBuildOrder(...args)
        },
    }
})

const HOUSE = 'build house from wood then wood'

// What a point whose `#if` condition holds builds. A number is its score: a 5:00 run on wood scores 50 per
// house from 3 houses up, and 100 (the auto-houses) for any point no cell names. 'stall' adds a step that
// never starts, so the stall rule rejects the point; 'invalid' fails the expansion; 'unknown' writes a line
// textToBuildOrder rejects.
type Cell = number | 'stall' | 'invalid' | 'unknown'

function cellLines(condition: string, cell: Cell): string[] {
    if (cell === 'stall') return [`#if ${condition}`, 'produce spearman from barracks', '#end']
    if (cell === 'unknown') return [`#if ${condition}`, 'produce nonsense from barracks', '#end']
    const count = cell === 'invalid' ? 201 : cell / 50
    return [`#if ${condition}`, `#repeat ${count}`, HOUSE, '#end', '#end']
}

function parsed(text: string): SearchTemplate {
    const result = parseSearchTemplate(text, ENGLISH)
    if (!result.ok) throw new Error(`expected a template, got ${JSON.stringify(result.issues)}`)
    return result.template
}

// `holes` are `#search hole` arguments; every hole is used by the last `#if`, which never holds. A `#search float`
// directive replaces the default weight-0 window, since a template allows only one.
function landscape(holes: string[], cells: [string, Cell][], directives: string[] = []): SearchTemplate {
    const names = holes.map((hole) => hole.split(' ')[0])
    return parsed(
        [
            ...holes.map((hole) => `#search hole ${hole}`),
            '#search duration 5:00',
            '#search score buildings at 5:00',
            ...(directives.some((directive) => directive.startsWith('#search float')) ? [] : ['#search float weight 0 from 0:00 to 5:00']),
            ...directives,
            'start -> wood',
            ...cells.flatMap(([condition, cell]) => cellLines(condition, cell)),
            `#if 0 * (${names.join(' + ')})`,
            '#end',
        ].join('\n'),
    )
}

interface Run {
    outcome: SearchOutcome
    logged: SearchCandidate[]
    stopChecks: number
}

function search(template: SearchTemplate, options: Omit<SearchOptions, 'onCandidate'> = {}): Run {
    const run: Run = { outcome: undefined as unknown as SearchOutcome, logged: [], stopChecks: 0 }
    const { shouldStop } = options
    run.outcome = searchBuilds(template, ENGLISH, {
        ...options,
        onCandidate: (candidate) => run.logged.push(candidate),
        shouldStop: () => {
            run.stopChecks += 1
            return shouldStop?.() ?? false
        },
    })
    return run
}

const scoreOf = (candidate: SearchCandidate) => candidate.breakdown.score

function indexSteps(template: SearchTemplate, from: SearchPoint, to: SearchPoint): number[] {
    return template.holes.map(({ name, values }) => Math.abs(values.indexOf(to[name]) - values.indexOf(from[name])))
}

// The number of holes moved, when each moved hole moved by exactly one list index; -1 otherwise.
function movedHoles(template: SearchTemplate, from: SearchPoint, to: SearchPoint): number {
    const steps = indexSteps(template, from, to).filter((step) => step > 0)
    return steps.every((step) => step === 1) ? steps.length : -1
}

const isSingleMove = (template: SearchTemplate, from: SearchPoint, to: SearchPoint) => movedHoles(template, from, to) === 1

const keyOf = (point: SearchPoint) => Object.values(point).join(',')
const listed = (candidates: SearchCandidate[]) => candidates.map(({ phase, point }) => `${phase} ${keyOf(point)}`)

const evaluatedBefore = (candidates: SearchCandidate[], index: number, point: SearchPoint) =>
    candidates.slice(0, index).some((candidate) => keyOf(candidate.point) === keyOf(point))

// A 6 x 6 plateau of 100 rising to 150, 200, 250 at (2, 2), (3, 2), (3, 3). The sweep from (1, 1) finds
// nothing, so the first round's single moves are all cached and a pair move reaches (2, 2).
const ROUNDS = landscape(['A 0..5 = 1', 'B 0..5 = 1'], [
    ['A == 2 and B == 2', 150],
    ['A == 3 and B == 2', 200],
    ['A == 3 and B == 3', 250],
])

// Points with an odd A are rejected; every other point scores 100.
const ODD_A_REJECTED = landscape(['A 0..9', 'B 0..9'], [['A - A / 2 * 2', 'stall']])

// Points with A + B odd score 150, the rest 100, with a peak the sweep finds at (1, 2).
const CHECKERBOARD = landscape(['A 0..5', 'B 0..5'], [
    ['A == 1 and B == 2', 400],
    ['(A + B) - (A + B) / 2 * 2', 150],
])

// Every point scores 100, so no move improves and the current point is always the last start or restart point.
const CUBE = landscape(['A 0..9', 'B 0..9', 'C 0..9'], [])

describe('searchBuilds evaluation', () => {
    const template = landscape(['A 0..2'], [
        ['A == 1', 'invalid'],
        ['A == 2', 'unknown'],
    ])

    it('makes a failed expansion and rejected text invalid candidates that are counted, logged and never best', () => {
        const { outcome, logged } = search(template, { budget: 10 })
        const [start, expansion, text] = outcome.candidates
        expect(listed(outcome.candidates)).toStrictEqual(['start 0', 'sweep 1', 'sweep 2'])
        expect(expansion.breakdown.rejection).toStrictEqual({ kind: 'invalid', reason: '#repeat count 201 on line 7 is outside 0..200' })
        expect(text.breakdown.rejection).toMatchObject({ kind: 'invalid', reason: expect.stringContaining('nonsense') })
        expect(outcome.evaluated).toBe(3)
        expect(logged).toStrictEqual(outcome.candidates)
        expect(outcome.best).toBe(start)
    })

    it('lets an engine exception propagate instead of making the candidate invalid', () => {
        engine.fail = true
        try {
            expect(() => searchBuilds(template, ENGLISH, { budget: 10 })).toThrow('engine failure')
        } finally {
            engine.fail = false
        }
    })
})

describe('searchBuilds order', () => {
    it('lists the start point first, then sweeps each hole in order from the point the previous hole moved to', () => {
        const { outcome } = search(landscape(['A 0..2', 'B 0..2'], [['A == 2 and B == 0', 150]]), { budget: 5 })
        expect(listed(outcome.candidates)).toStrictEqual(['start 0,0', 'sweep 1,0', 'sweep 2,0', 'sweep 2,1', 'sweep 2,2'])
        expect(outcome.candidates.map((candidate) => candidate.index)).toStrictEqual([0, 1, 2, 3, 4])
    })

    it('walks single moves hole by hole, down before up, restarts the round at the first improvement and draws pairs only after every single move', () => {
        const { outcome } = search(ROUNDS, { budget: 24 })
        expect(listed(outcome.candidates.slice(0, 23))).toStrictEqual([
            'start 1,1',
            ...['0,1', '2,1', '3,1', '4,1', '5,1', '1,0', '1,2', '1,3', '1,4', '1,5'].map((point) => `sweep ${point}`),
            ...['0,0', '0,2', '2,0', '2,2'].map((point) => `pair ${point}`),
            'neighbour 3,2',
            'neighbour 4,2',
            'neighbour 3,3',
            ...['2,3', '4,3', '3,4'].map((point) => `neighbour ${point}`),
            'pair 2,4',
            'pair 4,4',
        ])
        expect(outcome.candidates[23]?.phase).toBe('restart')
    })

    it('moves a rejected current point to an accepted candidate and not to a rejected one', () => {
        const template = landscape(['A 0..2', 'B 0..2'], [
            ['A == 0 and B == 0', 'stall'],
            ['B == 0', 'stall'],
            ['A == 0 and B == 1', 150],
        ])
        const { outcome } = search(template, { budget: 7 })
        expect(outcome.candidates[0].breakdown.rejection?.kind).toBe('stall')
        expect(listed(outcome.candidates)).toStrictEqual(['start 0,0', 'sweep 1,0', 'sweep 2,0', 'sweep 0,1', 'sweep 0,2', 'neighbour 1,1', 'pair 1,2'])
    })

    it('moves a neighbour one list index in one hole and a pair one index in each of two holes from the current point', () => {
        const { outcome } = search(CUBE, { budget: 120 })
        expect(new Set(outcome.candidates.map((candidate) => candidate.phase))).toStrictEqual(new Set(['start', 'sweep', 'neighbour', 'pair', 'restart']))
        let current = outcome.candidates[0]
        for (const candidate of outcome.candidates) {
            if (candidate.phase === 'restart') current = candidate
            if (candidate.phase !== 'neighbour' && candidate.phase !== 'pair') continue
            expect(movedHoles(CUBE, current.point, candidate.point), listed([current, candidate]).join(' then ')).toBe(candidate.phase === 'neighbour' ? 1 : 2)
        }
    })
})

describe('searchBuilds acceptance', () => {
    it('marks improved exactly the candidates that beat the global best when scored', () => {
        const { outcome } = search(landscape(['A 0..4'], [['A == 0', 'stall'], ['A == 1', 'invalid'], ['A == 2', 150], ['A == 3', 150], ['A == 4', 200]]))
        expect(outcome.candidates.map(scoreOf)).toStrictEqual([null, null, 150, 150, 200])
        expect(outcome.candidates.map((candidate) => candidate.improved)).toStrictEqual([false, false, true, false, true])
    })

    it('does not mark improved a local improvement after a restart that stays below the global best', () => {
        const { outcome } = search(CHECKERBOARD, { budget: 36 })
        const local = outcome.candidates.filter(
            (candidate, index) => index > 0 && outcome.candidates[index - 1].phase === 'restart' && candidate.phase === 'neighbour' && (scoreOf(candidate) ?? 0) > (scoreOf(outcome.candidates[index - 1]) ?? 0),
        )
        expect(local.length).toBeGreaterThan(0)
        let best = -Infinity
        for (const candidate of outcome.candidates) {
            const score = scoreOf(candidate)
            expect(candidate.improved, listed([candidate])[0]).toBe(score !== null && score > best)
            if (score !== null && score > best) best = score
        }
    })

    it('makes a rejected restart point the current point until a neighbour of it is accepted', () => {
        const { outcome } = search(ODD_A_REJECTED, { budget: 100 })
        const { candidates } = outcome
        const fresh = candidates.filter(
            ({ phase, breakdown, point, index }) => phase === 'restart' && breakdown.score === null && !evaluatedBefore(candidates, index, { ...point, A: point.A - 1 }),
        )
        expect(fresh.length).toBeGreaterThan(0)
        expect(fresh.filter((restart) => candidates[restart.index + 2]?.phase === 'neighbour').length).toBeGreaterThan(0)
        for (const restart of fresh) {
            const next = candidates[restart.index + 1]
            expect(listed([next])).toStrictEqual([`neighbour ${restart.point.A - 1},${restart.point.B}`])
            const after = candidates[restart.index + 2]
            // A single move of the accepted neighbour is never a single move of the restart point next to it.
            if (after?.phase === 'neighbour') expect(isSingleMove(ODD_A_REJECTED, next.point, after.point), listed([restart, next, after]).join(' then ')).toBe(true)
        }
    })

    it('moves the current point to a cached move that beats it without listing or logging it', () => {
        const { outcome, logged } = search(ODD_A_REJECTED, { budget: 100 })
        const { candidates } = outcome
        const cachedBetter = candidates.filter(
            ({ phase, breakdown, point, index }) =>
                phase === 'restart' && breakdown.score === null && evaluatedBefore(candidates, index, { ...point, A: point.A - 1 }) && ['neighbour', 'pair'].includes(candidates[index + 1]?.phase),
        )
        expect(cachedBetter.length).toBeGreaterThan(0)
        for (const restart of cachedBetter) {
            const cached = { ...restart.point, A: restart.point.A - 1 }
            const next = candidates[restart.index + 1]
            expect(movedHoles(ODD_A_REJECTED, cached, next.point), listed([restart, next]).join(' then ')).toBe(next.phase === 'neighbour' ? 1 : 2)
        }
        expect(logged).toStrictEqual(candidates)
    })
})

describe('searchBuilds cache and budget', () => {
    const SMALL = landscape(['A 0..2', 'B 0..2'], [['A == 2 and B == 0', 150]])

    it('evaluates each point once and logs each candidate once, in order', () => {
        const { outcome, logged } = search(SMALL, { budget: 100 })
        const points = outcome.candidates.map((candidate) => keyOf(candidate.point))
        expect(new Set(points).size).toBe(points.length)
        expect(outcome.evaluated).toBe(outcome.candidates.length)
        expect(logged.length).toBe(outcome.candidates.length)
        logged.forEach((candidate, index) => expect(candidate).toBe(outcome.candidates[index]))
    })

    it.each([1, 7, 60])('stops at a budget of %i on a grid over ten times its size', (budget) => {
        const { outcome } = search(CUBE, { budget })
        expect([outcome.evaluated, outcome.candidates.length, outcome.stoppedBy]).toStrictEqual([budget, budget, 'budget'])
    })

    it('takes the budget from options over the template', () => {
        const template = landscape(['A 0..9', 'B 0..9', 'C 0..9'], [], ['#search budget 12'])
        expect([search(template).outcome.evaluated, search(template, { budget: 5 }).outcome.evaluated]).toStrictEqual([12, 5])
    })

    it('returns nothing for a budget of 0', () => {
        const { outcome } = search(SMALL, { budget: 0 })
        expect(outcome).toStrictEqual({ best: null, bestText: null, evaluated: 0, stoppedBy: 'budget', candidates: [] })
    })

    it('ends with budget, not exhausted, when the budget equals the grid size', () => {
        const { outcome } = search(SMALL, { budget: 9 })
        expect([outcome.evaluated, outcome.stoppedBy]).toStrictEqual([9, 'budget'])
    })

    it('ends exhausted with every point of a small grid evaluated once', () => {
        const { outcome } = search(SMALL, { budget: 100 })
        expect([outcome.evaluated, outcome.stoppedBy]).toStrictEqual([9, 'exhausted'])
    })

    it('keeps restarting on a grid past the safe integer range until the budget', () => {
        // 64 ** 9 = 2 ** 54 points, a multiple of 2 ** 32; every point but the start is invalid, so the sweep
        // and the pairs cost no simulation.
        const holes = Array.from({ length: 9 }, (_, index) => `H${index} 0..63`)
        const template = landscape(holes, [[holes.map((hole) => hole.split(' ')[0]).join(' + '), 'invalid']])
        const { outcome } = search(template, { budget: 1000 })
        expect(outcome.candidates.some((candidate) => candidate.phase === 'restart')).toBe(true)
        expect([outcome.evaluated, outcome.stoppedBy]).toStrictEqual([1000, 'budget'])
    })
})

describe('drawRestartPoint', () => {
    it('gives up after 50 evaluated draws, one random value per hole each', () => {
        const random = vi.fn(() => 0.5)
        expect(drawRestartPoint([3, 4, 5], random, () => true)).toBeNull()
        expect(random).toHaveBeenCalledTimes(150)
    })

    it('returns the indices of the 50th draw when only it is unevaluated', () => {
        const values: number[] = []
        const random = () => values[values.push(((values.length + 1) * 0.37) % 1) - 1]
        let draws = 0
        const indices = drawRestartPoint([3, 10], random, () => ++draws < 50)
        const [first, second] = values.slice(98)
        expect([values.length, indices]).toStrictEqual([100, [Math.floor(first * 3), Math.floor(second * 10)]])
    })
})

describe('searchBuilds restarts, cancel and determinism', () => {
    it('restarts from a point not evaluated before', () => {
        const { outcome } = search(CHECKERBOARD, { budget: 36 })
        const restarts = outcome.candidates.filter((candidate) => candidate.phase === 'restart')
        expect(restarts.length).toBeGreaterThan(0)
        for (const restart of restarts) expect(evaluatedBefore(outcome.candidates, restart.index, restart.point)).toBe(false)
    })

    it('stops before the first simulation when shouldStop is true from the start', () => {
        const { outcome } = search(CUBE, { shouldStop: () => true })
        expect([outcome.stoppedBy, outcome.evaluated, outcome.best]).toStrictEqual(['stopped', 0, null])
    })

    it('stops after exactly N simulations when shouldStop turns true then', () => {
        let calls = 0
        const { outcome } = search(CUBE, { shouldStop: () => ++calls > 4 })
        expect([outcome.stoppedBy, outcome.candidates.length]).toStrictEqual(['stopped', 4])
    })

    it('checks shouldStop once per simulation and never on a cache hit', () => {
        // The sweep of the first hole revisits the start point, a cache hit.
        const { outcome, stopChecks } = search(landscape(['A 0..2', 'B 0..2'], []), { budget: 100 })
        expect(outcome.stoppedBy).toBe('exhausted')
        expect(stopChecks).toBe(outcome.candidates.length)
    })

    it('ends with budget, without another shouldStop call, when the budget is reached first', () => {
        let calls = 0
        const { outcome, stopChecks } = search(CUBE, { budget: 6, shouldStop: () => ++calls > 6 })
        expect([outcome.stoppedBy, outcome.evaluated, stopChecks]).toStrictEqual(['budget', 6, 6])
    })

    it('gives identical outcomes for the same template, seed and budget', () => {
        expect(search(CHECKERBOARD, { budget: 30 }).outcome).toStrictEqual(search(CHECKERBOARD, { budget: 30 }).outcome)
    })

    it('seeds the stream from options.seed over the template seed', () => {
        const seeded = landscape(['A 0..5', 'B 0..5'], [['(A + B) - (A + B) / 2 * 2', 150]], ['#search seed 7'])
        const candidates = (options: SearchOptions) => listed(search(seeded, { budget: 36, ...options }).outcome.candidates)
        expect(candidates({ seed: 7 })).toStrictEqual(candidates({}))
        expect(candidates({ seed: 1 })).not.toStrictEqual(candidates({}))
    })
})

describe('searchBuilds best', () => {
    it('keeps the first-found highest-scoring candidate and its expanded text', () => {
        // A = 4 is accepted after the tie at A = 3, so a text kept from the last accepted candidate differs.
        const template = landscape(['A 0..4'], [['A == 1', 200], ['A == 3', 200]])
        const { outcome } = search(template, { budget: 10 })
        expect(outcome.best?.point).toStrictEqual({ A: 1 })
        const expanded = expandSearchTemplate(template, { A: 1 })
        expect(outcome.bestText).toBe(expanded.ok ? expanded.text : 'no text')
    })

    it.each([
        ['an age is never reached', '#search age 2 by 1:00', 'age'],
        ['the float window holds no sample', '#search float weight 1 from 0:01 to 0:04', 'invalid'],
    ])('gives no best when every candidate is rejected because %s', (_label, directive, kind) => {
        const { outcome } = search(landscape(['A 0..2'], [], [directive]), { budget: 10 })
        expect(outcome.candidates.map((candidate) => candidate.breakdown.rejection?.kind)).toStrictEqual([kind, kind, kind])
        expect([outcome.best, outcome.bestText]).toStrictEqual([null, null])
    })
})
