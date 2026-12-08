import { describe, expect, it } from 'vitest'
import type { SimulationResult } from '../../../lib/aoe4-build-order/model'
import type { RunPosition } from './chart-rows'
import { compareTable, keyNumbers, type CompareRun, type CompareTableRow, type KeyNumbers, type KeyValue } from './compare'

function result(durationSeconds: number, over: Partial<SimulationResult> = {}): SimulationResult {
    const times: number[] = []
    for (let t = 0; t <= durationSeconds; t += 100) times.push(t)
    return {
        durationSeconds,
        times,
        spent: { villagers: [], military: times.map((t) => t * 2), buildings: [], research: [] },
        ages: [{ age: 2, reachedAt: 300.5 }, { age: 3, reachedAt: 700 }],
        populationCapReachedAt: null,
        ...over,
    } as SimulationResult
}

const v = (value: number): KeyValue => ({ value })
const NOT_REACHED: KeyValue = { value: null, reason: 'not-reached' }
const RUN_ENDED: KeyValue = { value: null, reason: 'run-ended' }

const numbers = (over: Partial<KeyNumbers> = {}): KeyNumbers => ({
    militarySpent: { 600: v(1), 900: v(2), 1200: v(3) },
    ageReachedAt: { 2: v(10), 3: v(20), 4: v(30) },
    populationCapReachedAt: v(40),
    ...over,
})

describe('keyNumbers', () => {
    it('reads military spent at the key sample and run-ended past the duration', () => {
        expect(keyNumbers(result(700)).militarySpent).toEqual({ 600: v(1200), 900: RUN_ENDED, 1200: RUN_ENDED })
    })

    it('reads each age from its ages entry and not-reached for an age not reached', () => {
        expect(keyNumbers(result(700)).ageReachedAt).toEqual({ 2: v(300.5), 3: v(700), 4: NOT_REACHED })
    })

    it.each([
        [null, NOT_REACHED],
        [0, v(0)],
        [512.5, v(512.5)],
    ])('maps populationCapReachedAt %s', (value, expected) => {
        expect(keyNumbers(result(700, { populationCapReachedAt: value })).populationCapReachedAt).toEqual(expected)
    })
})

const KEYS = ['military-600', 'military-900', 'military-1200', 'age-2', 'age-3', 'age-4', 'pop-cap']

const run = (position: RunPosition, over: Partial<CompareRun> = {}): CompareRun => ({
    position,
    name: `Build ${position}`,
    numbers: numbers(),
    status: 'ok',
    durationSeconds: 1200,
    ...over,
})

const allOf = (n: number): KeyNumbers =>
    numbers({
        militarySpent: { 600: v(n), 900: v(n), 1200: v(n) },
        ageReachedAt: { 2: v(n), 3: v(n), 4: v(n) },
        populationCapReachedAt: v(n),
    })

const row = (runs: CompareRun[], key: string): CompareTableRow | undefined => compareTable(runs).rows.find((r) => r.key === key)

describe('compareTable', () => {
    it('keeps the seven keys in order with their labels', () => {
        const { rows } = compareTable([run(1), run(2)])
        expect(rows.map((r) => r.key)).toEqual(KEYS)
        expect(rows.map((r) => r.label)).toEqual([
            'Military spent at 10 min',
            'Military spent at 15 min',
            'Military spent at 20 min',
            'Feudal age reached',
            'Castle age reached',
            'Imperial age reached',
            'Population cap reached',
        ])
    })

    it('returns one cell per run in the order given, each holding that run own value', () => {
        const runs = [run(3, { numbers: allOf(3) }), run(1, { numbers: allOf(1) }), run(2, { numbers: allOf(2) })]
        expect(row(runs, 'age-2')?.cells).toEqual([
            { position: 3, value: v(3) },
            { position: 1, value: v(1) },
            { position: 2, value: v(2) },
        ])
    })

    it('drops a row only blank runs lack, and keeps one that has a value in any run', () => {
        const blank = numbers({
            militarySpent: { 600: v(1), 900: RUN_ENDED, 1200: RUN_ENDED },
            ageReachedAt: { 2: v(10), 3: NOT_REACHED, 4: NOT_REACHED },
            populationCapReachedAt: NOT_REACHED,
        })
        const other = numbers({ ageReachedAt: { 2: v(10), 3: v(20), 4: NOT_REACHED }, populationCapReachedAt: NOT_REACHED })
        expect(compareTable([run(1, { numbers: blank })]).rows.map((r) => r.key)).toEqual(['military-600', 'age-2'])
        expect(compareTable([run(1, { numbers: blank }), run(2, { numbers: other })]).rows.map((r) => r.key)).toEqual([
            'military-600', 'military-900', 'military-1200', 'age-2', 'age-3',
        ])
    })

    it('returns no rows when every row is blank in every run', () => {
        const blank = numbers({
            militarySpent: { 600: RUN_ENDED, 900: RUN_ENDED, 1200: RUN_ENDED },
            ageReachedAt: { 2: NOT_REACHED, 3: NOT_REACHED, 4: NOT_REACHED },
            populationCapReachedAt: NOT_REACHED,
        })
        expect(compareTable([run(1, { numbers: blank }), run(2, { numbers: blank })]).rows).toEqual([])
    })

    it.each(['running', 'unavailable', 'failed'] as const)('gives a null cell for a %s run and drops a row only it has a value for', (status) => {
        const only = numbers({ populationCapReachedAt: v(5) })
        const empty = numbers({ populationCapReachedAt: NOT_REACHED })
        const runs = [run(1, { numbers: empty }), run(2, { numbers: only, status })]
        expect(row(runs, 'pop-cap')).toBeUndefined()
        expect(row(runs, 'age-2')?.cells).toEqual([{ position: 1, value: v(10) }, { position: 2, value: null }])
    })

    it('gives a null cell for a run with no numbers', () => {
        expect(row([run(1), run(2, { numbers: null, status: 'running' })], 'age-2')?.cells[1]).toEqual({ position: 2, value: null })
    })

    it.each([
        ['military-600', 5, 3, [1]],
        ['military-600', 3, 5, [2]],
        ['age-2', 5, 3, [2]],
        ['age-2', 3, 5, [1]],
        ['pop-cap', 3, 5, [1]],
        ['pop-cap', 5, 3, [2]],
        ['pop-cap', 5, 5, [1, 2]],
        ['military-600', 5, 5, [1, 2]],
    ])('marks best of %s with values %s and %s as %j', (key, first, second, best) => {
        expect(row([run(1, { numbers: allOf(first) }), run(2, { numbers: allOf(second) })], key)?.best).toEqual(best)
    })

    it('marks every tied position of three runs and not the worse one', () => {
        const runs = [run(1, { numbers: allOf(7) }), run(2, { numbers: allOf(9) }), run(3, { numbers: allOf(9) })]
        expect(row(runs, 'military-900')?.best).toEqual([2, 3])
        expect(row(runs, 'age-3')?.best).toEqual([1])
    })

    it('marks nothing for a single run with a value', () => {
        expect(compareTable([run(1)]).rows.map((r) => r.best)).toEqual(KEYS.map(() => []))
    })

    it('marks nothing when only one run has a value in the row', () => {
        const runs = [run(1), run(2, { numbers: numbers({ populationCapReachedAt: NOT_REACHED }) })]
        expect(row(runs, 'pop-cap')?.best).toEqual([])
    })

    it('never marks a run that is not ok, even when its numbers would win', () => {
        const runs = [run(1, { numbers: allOf(9) }), run(2, { numbers: allOf(1), status: 'failed' }), run(3, { numbers: allOf(8) })]
        expect(row(runs, 'military-600')?.best).toEqual([1])
        expect(row(runs, 'age-2')?.best).toEqual([3])
    })

    it('never marks a run whose value is missing', () => {
        const runs = [run(1, { numbers: numbers({ militarySpent: { 600: v(4), 900: RUN_ENDED, 1200: RUN_ENDED } }) }), run(2), run(3)]
        expect(row(runs, 'military-900')?.best).toEqual([2, 3])
    })
})
