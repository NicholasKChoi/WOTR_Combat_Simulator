import { describe, expect, it } from 'vitest'
import type { CheckpointResult } from './compare'
import { summarizeGuides } from './summary'
import { FEUDAL, comparisonOf, resultOf } from './test-helpers'

const feudal = (simValue: number | null, status: CheckpointResult['status'] = 'outside') => resultOf(FEUDAL, 240, simValue, status)
const castle = (simValue: number | null, id = 'castle') => resultOf({ id, at: 600, kind: 'age', age: 3 }, 600, simValue, 'outside')
const villagers = (status: CheckpointResult['status']) => resultOf({ id: `villagers-${status}`, at: 100, kind: 'villagers', count: 9 }, 9, 9, status)
const banked = resultOf({ id: 'bank', at: 100, kind: 'banked', resource: 'food', amount: 100 }, 100, 900, 'reported')

describe('summarizeGuides', () => {
    it('counts guides, holdouts and enforced checkpoints by status, at the given patch', () => {
        const comparisons = [
            comparisonOf([feudal(250, 'within-default'), villagers('within-exception'), banked]),
            comparisonOf([feudal(240, 'within-default'), villagers('outside'), villagers('not-reached')], { role: 'holdout' }),
            comparisonOf([feudal(240, 'within-default')]),
        ]
        expect(summarizeGuides(comparisons, '17.1')).toMatchObject({ patch: '17.1', guides: 3, holdoutGuides: 1, checkpoints: 6, withinDefault: 3, withinException: 1 })
    })

    it.each([
        ['an early Feudal miss as the largest', [comparisonOf([feudal(250)]), comparisonOf([feudal(215)])], 'feudal', 2, 25],
        ['an early Castle miss as the largest', [comparisonOf([feudal(240), castle(610)]), comparisonOf([feudal(240), castle(550)])], 'castle', 2, 50],
        ['no miss when a guide does not reach the age', [comparisonOf([feudal(240), castle(610)]), comparisonOf([feudal(240), castle(null)])], 'castle', 2, null],
        ['a miss of 0 with no Castle guide', [comparisonOf([feudal(270)])], 'castle', 0, 0],
        ['only the guides that carry the age', [comparisonOf([feudal(240), castle(590), castle(605, 'again')]), comparisonOf([feudal(270)])], 'castle', 1, 10],
    ] as const)('gives %s', (_, comparisons, age, guides, largestMissSeconds) => {
        expect(summarizeGuides(comparisons, 'any')[age]).toEqual({ guides, largestMissSeconds })
    })
})
