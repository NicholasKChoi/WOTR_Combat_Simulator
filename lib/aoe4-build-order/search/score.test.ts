import { describe, expect, it } from 'vitest'
import { RESOURCE_KINDS } from '../model'
import type { ResourceKind, SimulationResult, StepTiming } from '../model'
import { buildOrderCatalog } from '../schema'
import { ENGLISH, inputsFor } from '../test-helpers'
import { simulateBuildOrder } from '../simulate'
import { textToBuildOrder } from '../text-to-build'
import { invalidBreakdown, scoreSearchResult } from './score'
import { expandSearchTemplate, parseSearchTemplate } from './template'
import type { SearchTemplate } from './template'

// F is used only in an #if condition, so the body is the start line alone.
function template(directives: string[]): SearchTemplate {
    const parsed = parseSearchTemplate(['#search hole F 1,2', ...directives, 'start -> sheep', '#if F', '#end'].join('\n'), ENGLISH)
    if (!parsed.ok) throw new Error(`expected a template, got ${JSON.stringify(parsed.issues)}`)
    return parsed.template
}

// Samples just outside the default float window (8:00 to 16:00) at 7:55 and 16:05, and on its ends.
const TIMES = [0, 475, 480, 900, 905, 960, 965, 1200]
const MILITARY = [0, 10, 20, 300, 330, 400, 450, 700]
const OUTSIDE = 1000
// In-window values per resource; the samples at 7:55 and 16:05 hold OUTSIDE.
const IN_WINDOW: Record<ResourceKind, number[]> = { food: [10, 20, 30, 40], wood: [1, 2, 3, 6], gold: [0, 0, 8, 0], stone: [5, 5, 5, 5] }
const END: Record<ResourceKind, number> = { food: 77, wood: 66, gold: 55, stone: 44 }

const floatSeries = (resource: ResourceKind) => [0, OUTSIDE, ...IN_WINDOW[resource], OUTSIDE, END[resource]]

function series<T>(value: (resource: ResourceKind) => T): Record<ResourceKind, T> {
    return Object.fromEntries(RESOURCE_KINDS.map((resource) => [resource, value(resource)])) as Record<ResourceKind, T>
}

function timing(step: number, status: StepTiming['status'], armedAt: number | null, waitingOn: StepTiming['waitingOn'] = 'resources'): StepTiming {
    return { step, source: step, copy: 1, status, armedAt, startedAt: null, completedAt: null, skippedAt: null, waitSeconds: 0, waitingOn, waitBreakdown: {}, waitingFor: null, waitDetails: [] }
}

function result(overrides: Partial<SimulationResult> = {}): SimulationResult {
    const zeros = () => TIMES.map(() => 0)
    return {
        civ: 'english',
        durationSeconds: 1200,
        sampleSeconds: 5,
        times: TIMES,
        unitsProduced: [],
        productionBuildings: [],
        gatherRates: series(zeros),
        gatherers: series(zeros),
        floating: series(floatSeries),
        gathered: series(zeros),
        spent: { villagers: zeros(), military: MILITARY, buildings: zeros(), research: zeros() },
        spawnedPopulation: zeros(),
        populationCapReachedAt: null,
        steps: [],
        ages: [{ age: 1, reachedAt: 0 }],
        notes: [],
        depletions: [],
        warnings: [],
        markers: [],
        ...overrides,
    }
}

const mean = (values: number[]) => values.reduce((sum, value) => sum + value, 0) / values.length
const AVERAGES = series((resource) => mean(IN_WINDOW[resource]))
const AVERAGE_SUM = RESOURCE_KINDS.reduce((sum, resource) => sum + AVERAGES[resource], 0)

describe('scoreSearchResult terms', () => {
    it('lists spend terms in written order, averages float over the inclusive window, reads the end float and subtracts the weighted penalty', () => {
        const breakdown = scoreSearchResult(result(), template(['#search score military at 20:00 15:00', '#search float weight 2 from 8:00 to 16:00']))
        expect(breakdown).toStrictEqual({
            score: 700 + 300 - 2 * AVERAGE_SUM,
            rejection: null,
            spendTerms: [
                { at: 1200, spent: 700 },
                { at: 900, spent: 300 },
            ],
            floatAverages: AVERAGES,
            floatPenalty: 2 * AVERAGE_SUM,
            endFloat: END,
            ages: [],
        })
    })

    it('gives a penalty of 0 at weight 0 and still reports the averages', () => {
        const breakdown = scoreSearchResult(result(), template(['#search float weight 0 from 8:00 to 16:00']))
        expect([breakdown.floatPenalty, breakdown.floatAverages, breakdown.score]).toStrictEqual([0, AVERAGES, 300 + 700])
    })

    // 7:56 to 7:59 lies between the samples at 7:55 and 8:00; 7:56 to 8:00 holds only the 8:00 sample.
    it('rejects a float window that holds no sample as invalid, with zero float terms and the other terms read from the result', () => {
        const breakdown = scoreSearchResult(result(), template(['#search float weight 2 from 7:56 to 7:59']))
        expect(breakdown).toStrictEqual({
            score: null,
            rejection: { kind: 'invalid', reason: 'float window 7:56 to 7:59 holds no sample' },
            spendTerms: [
                { at: 900, spent: 300 },
                { at: 1200, spent: 700 },
            ],
            floatAverages: series(() => 0),
            floatPenalty: 0,
            endFloat: END,
            ages: [],
        })
    })

    it('accepts a float window holding exactly one sample and averages that sample', () => {
        const breakdown = scoreSearchResult(result(), template(['#search float weight 2 from 7:56 to 8:00']))
        const first = series((resource) => IN_WINDOW[resource][0])
        const sum = RESOURCE_KINDS.reduce((total, resource) => total + first[resource], 0)
        expect([breakdown.rejection, breakdown.floatAverages, breakdown.score]).toStrictEqual([null, first, 1000 - 2 * sum])
    })

    it.each([
        ['15:02, between samples, reads the sample before it, not the next one', '15:02', 902, 300],
        ['15:04, nearer the next sample, reads the sample before it, not the nearest', '15:04', 904, 300],
        ['15:05, on a sample, reads that sample', '15:05', 905, 330],
    ])('a score time at %s', (_label, text, at, spent) => {
        expect(scoreSearchResult(result(), template([`#search score military at ${text}`])).spendTerms).toStrictEqual([{ at, spent }])
    })
})

describe('scoreSearchResult constraints', () => {
    const AGES = ['#search age 3 by 10:00', '#search age 2 by 5:00']

    it.each<[string, SimulationResult['ages'], unknown, [number | null, number | null]]>([
        ['accepts ages reached on their deadlines', [{ age: 2, reachedAt: 300 }, { age: 3, reachedAt: 600 }], null, [300, 600]],
        ['rejects an age reached after its deadline', [{ age: 2, reachedAt: 300 }, { age: 3, reachedAt: 601 }], { kind: 'age', age: 3, reachedAt: 601, deadline: 600 }, [300, 601]],
        ['rejects an age never reached', [{ age: 2, reachedAt: 300 }], { kind: 'age', age: 3, reachedAt: null, deadline: 600 }, [300, null]],
        ['reports the lowest of two failing ages', [{ age: 2, reachedAt: 301 }], { kind: 'age', age: 2, reachedAt: 301, deadline: 300 }, [301, null]],
    ])('%s', (_label, ages, rejection, reached) => {
        const breakdown = scoreSearchResult(result({ ages: [{ age: 1, reachedAt: 0 }, ...ages] }), template(AGES))
        expect(breakdown.rejection).toStrictEqual(rejection)
        expect(breakdown.ages).toStrictEqual([
            { age: 2, reachedAt: reached[0] },
            { age: 3, reachedAt: reached[1] },
        ])
    })

    // The run ends at 1000 s while the template's duration is 20:00, so 120 s of stall reaches back to 880 s.
    const STALL_RUN = { durationSeconds: 1000 }

    it.each<[string, string, StepTiming[], unknown]>([
        ['rejects a waiting step armed exactly stall seconds before the run ends', '120s', [timing(0, 'completed', 0), timing(1, 'waiting', 880, 'villagers')], { kind: 'stall', step: 1, waitingOn: 'villagers', armedAt: 880 }],
        ['accepts a waiting step armed a second later', '120s', [timing(0, 'waiting', 881)], null],
        ['accepts a completed step armed early', '0s', [timing(0, 'completed', 0)], null],
        ['accepts an in-progress step armed early', '0s', [timing(0, 'in-progress', 0)], null],
        ['accepts a not-reached step', '0s', [timing(0, 'not-reached', 0)], null],
        ['accepts a skipped step', '0s', [timing(0, 'skipped', 0)], null],
        ['accepts a waiting step with no armedAt at stall 0s', '0s', [timing(0, 'waiting', null)], null],
        ['rejects any waiting step with a numeric armedAt at stall 0s', '0s', [timing(0, 'waiting', 1000, 'population')], { kind: 'stall', step: 0, waitingOn: 'population', armedAt: 1000 }],
        ['reports the lower of two stalled steps', '120s', [timing(0, 'completed', 0), timing(1, 'waiting', 10, 'prerequisite'), timing(2, 'waiting', 5, 'resources')], { kind: 'stall', step: 1, waitingOn: 'prerequisite', armedAt: 10 }],
        ['rejects a stalled step waiting on nothing, carrying waitingOn null', '120s', [timing(0, 'waiting', 100, null)], { kind: 'stall', step: 0, waitingOn: null, armedAt: 100 }],
    ])('%s', (_label, stall, steps, rejection) => {
        expect(scoreSearchResult(result({ ...STALL_RUN, steps }), template([`#search stall ${stall}`])).rejection).toStrictEqual(rejection)
    })

    it('reports a failing age before a stall, with score null and every term present', () => {
        const scored = template([...AGES, '#search stall 0s'])
        const accepted = scoreSearchResult(result({ ages: [{ age: 1, reachedAt: 0 }, { age: 2, reachedAt: 300 }, { age: 3, reachedAt: 600 }] }), scored)
        const failing = scoreSearchResult(result({ steps: [timing(0, 'waiting', 0)] }), scored)
        expect(accepted.score).toBe(1000 - 4 * AVERAGE_SUM)
        expect(failing).toStrictEqual({
            ...accepted,
            score: null,
            rejection: { kind: 'age', age: 2, reachedAt: null, deadline: 300 },
            ages: [
                { age: 2, reachedAt: null },
                { age: 3, reachedAt: null },
            ],
        })
    })

    it('reports an empty float window before a failing age', () => {
        const breakdown = scoreSearchResult(result(), template([...AGES, '#search float weight 1 from 7:56 to 7:59']))
        expect([breakdown.rejection, breakdown.score]).toStrictEqual([{ kind: 'invalid', reason: 'float window 7:56 to 7:59 holds no sample' }, null])
    })
})

describe('invalidBreakdown', () => {
    it('rejects as invalid with the reason, score null, zero terms and every age unreached', () => {
        const zeros = series(() => 0)
        expect(invalidBreakdown(template(['#search age 4 by 18:00', '#search age 2 by 5:00', '#search score research at 3:00 1:00']), 'division by zero')).toStrictEqual({
            score: null,
            rejection: { kind: 'invalid', reason: 'division by zero' },
            spendTerms: [
                { at: 180, spent: 0 },
                { at: 60, spent: 0 },
            ],
            floatAverages: zeros,
            floatPenalty: 0,
            endFloat: zeros,
            ages: [
                { age: 2, reachedAt: null },
                { age: 4, reachedAt: null },
            ],
        })
    })
})

describe('scoreSearchResult on a real run', () => {
    it('scores to the value recomputed from the run’s own samples', () => {
        const scored = template(['#search duration 2:00', '#search score villagers at 1:00 1:45', '#search float weight 1.5 from 0:20 to 0:45'])
        const expanded = expandSearchTemplate(scored, { F: 1 })
        const order = expanded.ok ? textToBuildOrder(expanded.text, buildOrderCatalog(ENGLISH)) : null
        if (order === null || !order.ok) throw new Error('expected the start line to convert')
        const run = simulateBuildOrder(order.order, ENGLISH, inputsFor(ENGLISH, { durationSeconds: 120 }))
        const at = (seconds: number) => run.times.indexOf(seconds)
        const villagers = run.spent.villagers
        const inWindow = (values: number[]) => values.filter((_, index) => run.times[index] >= 20 && run.times[index] <= 45)
        const penalty = 1.5 * RESOURCE_KINDS.reduce((sum, resource) => sum + mean(inWindow(run.floating[resource])), 0)
        expect(villagers[at(60)]).not.toBe(villagers[at(105)])
        expect(mean(run.floating.food)).not.toBe(mean(inWindow(run.floating.food)))
        expect(scoreSearchResult(run, scored).score).toBe(villagers[at(60)] + villagers[at(105)] - penalty)
    })
})
