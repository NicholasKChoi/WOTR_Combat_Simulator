import { describe, expect, it } from 'vitest'
import { DEFAULT_SEARCH_FORM } from '../../../lib/aoe4-build-order/search/template-form'
import type { SearchForm } from '../../../lib/aoe4-build-order/search/template-form'
import type { SearchProgress } from '../../../lib/aoe4-build-order/search/worker-protocol'
import { acceptedEntry as entry } from './search-test-helpers'
import { searchTableModel } from './search-table-model'

const progress = (patch: Partial<SearchProgress> = {}): SearchProgress => ({ evaluated: 40, budget: 100, best: [], rejected: [], ...patch })
const FORM: SearchForm = { ...DEFAULT_SEARCH_FORM, category: 'buildings' }

describe('searchTableModel rows', () => {
    const best = [entry(7, { W: 3, F: 9, B: 240 }, 500, [{ age: 2, reachedAt: 305 }, { age: 3, reachedAt: 605 }]), entry(2, { W: 4, F: 8, B: 300 }, 450)]
    const model = searchTableModel(progress({ best }), FORM, undefined)

    it('lists the rows best first in the order given, with rank, text and score', () => {
        expect(model.rows.map(({ rank, text, score }) => [rank, text, score])).toEqual([[1, 'build 7', 500], [2, 'build 2', 450]])
        expect(model.emptyText).toBeNull()
    })

    it('carries the hole values in the order of the point keys, not alphabetical', () => {
        expect(model.rows[0].holes).toEqual([{ name: 'W', value: 3 }, { name: 'F', value: 9 }, { name: 'B', value: 240 }])
    })

    it('headers each spend term with the form copy category and the term time, and carries the amounts and float penalty', () => {
        expect(model.rows[0].spend).toEqual([{ header: 'buildings spent by 15:00', spent: 120.5 }, { header: 'buildings spent by 20:00', spent: 480 }])
        expect(model.rows[0].floatPenalty).toBe(12.25)
    })

    it('reads the category from the form copy it is given, not from another form', () => {
        const live: SearchForm = { ...DEFAULT_SEARCH_FORM, category: 'villagers' }
        expect(searchTableModel(progress({ best }), FORM, undefined).rows[0].spend[0].header).toContain('buildings')
        expect(searchTableModel(progress({ best }), live, undefined).rows[0].spend[0].header).toContain('villagers')
    })

    it('gives each constrained age its time as m:ss, in the breakdown order, and none when unconstrained', () => {
        expect(model.rows[0].ages).toEqual([{ header: 'Age 2 reached', time: '5:05' }, { header: 'Age 3 reached', time: '10:05' }])
        expect(model.rows[1].ages).toEqual([])
    })
})

describe('searchTableModel summary and stop reason', () => {
    it('reads Evaluated <n> of <budget> with a budget and omits of while the budget is 0', () => {
        expect(searchTableModel(progress(), FORM, undefined).summary).toBe('Evaluated 40 of 100')
        expect(searchTableModel(progress({ evaluated: 0, budget: 0 }), FORM, undefined).summary).toBe('Evaluated 0')
    })

    it('has no stop reason while running and a different one for each stoppedBy value', () => {
        expect(searchTableModel(progress(), FORM, undefined).stopReason).toBeNull()
        const reasons = (['budget', 'exhausted', 'stopped'] as const).map((stoppedBy) => searchTableModel(progress(), FORM, stoppedBy).stopReason)
        expect(reasons.every((reason) => typeof reason === 'string' && reason !== '')).toBe(true)
        expect(new Set(reasons).size).toBe(3)
        expect(reasons[0]).toMatch(/budget/)
        expect(reasons[1]).toMatch(/every point/)
        expect(reasons[2]).toMatch(/Stopped before/)
    })
})

describe('searchTableModel rejections and the empty state', () => {
    const rejected: SearchProgress['rejected'] = [{ kind: 'stall', count: 9 }, { kind: 'invalid', count: 4 }, { kind: 'age', count: 2 }]

    it('keeps the rejection counts in the order given and names each kind differently', () => {
        const { rejections } = searchTableModel(progress({ rejected }), FORM, undefined)
        expect(rejections.map(({ kind, count }) => [kind, count])).toEqual([['stall', 9], ['invalid', 4], ['age', 2]])
        expect(new Set(rejections.map(({ text }) => text)).size).toBe(3)
        expect(rejections.map(({ text }) => text)).toEqual(['stalled step: 9', 'invalid build: 4', 'age reached too late: 2'])
    })

    it('gives the empty state with its exact text, the rejection counts and no row when there is no best', () => {
        const model = searchTableModel(progress({ rejected }), FORM, 'stopped')
        expect(model.emptyText).toBe('No candidate met the constraints yet.')
        expect(model.rows).toEqual([])
        expect(model.rejections).toHaveLength(3)
    })
})
