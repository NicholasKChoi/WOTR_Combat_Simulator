import { describe, expect, it } from 'vitest'
import { reportLines } from './report'
import { FEUDAL, comparisonOf, resultOf } from './test-helpers'

const first = comparisonOf(
    [
        resultOf({ id: 'wing', at: 300, kind: 'tech', tech: 'survival-techniques', event: 'started' }, 300, 270, 'within-exception'),
        resultOf(FEUDAL, 240, 250, 'within-default'),
        resultOf({ id: 'villagers', at: 200, kind: 'villagers', count: 10 }, 10, 7, 'outside'),
        resultOf({ id: 'house', at: 260, kind: 'building', building: 'house', event: 'started' }, 260, null, 'not-reached'),
        resultOf({ id: 'bank', at: 135, kind: 'banked', resource: 'food', amount: 100 }, 100, 400.04, 'reported'),
    ],
    { slug: 'zulu', role: 'holdout' },
    ['first problem', 'second problem'],
)
const second = comparisonOf(
    [
        resultOf({ id: 'gold', at: 100, kind: 'gatherers', resource: 'gold', count: 2 }, 2, 4, 'within-default'),
        resultOf({ id: 'scout', at: 150, kind: 'unit', unit: 'scout', count: 1 }, 150, 150, 'within-default'),
        resultOf({ id: 'villagers', at: 220, kind: 'villagers', count: 20 }, 20, 21, 'within-default'),
        resultOf(FEUDAL, 240, 220, 'outside'),
    ],
    { slug: 'alpha' },
)
const lines = reportLines([first, second])
const tables = lines.indexOf('By guide')

describe('reportLines', () => {
    it('lists the guides as given with their role, their checkpoints by time and their problems', () => {
        expect(lines.slice(0, tables)).toEqual([
            'zulu (holdout)',
            '  bank at 2:15: guide 100, simulated 400, difference +300, reported',
            '  villagers at 3:20: guide 10, simulated 7, difference -3, outside',
            '  feudal: guide 4:00, simulated 4:10, difference +0:10, within-default',
            '  house: guide 4:20, not reached, not-reached',
            '  wing: guide 5:00, simulated 4:30, difference -0:30, within-exception',
            '  problem: first problem',
            '  problem: second problem',
            '',
            'alpha (calibration)',
            '  gold at 1:40: guide 2, simulated 4, difference +2, within-default',
            '  scout: guide 2:30, simulated 2:30, difference 0:00, within-default',
            '  villagers at 3:40: guide 20, simulated 21, difference +1, within-default',
            '  feudal: guide 4:00, simulated 3:40, difference -0:20, outside',
            '',
        ])
    })

    it('ends with counts and mean differences per guide and per checkpoint kind', () => {
        expect(lines.slice(tables)).toEqual([
            'By guide',
            'zulu (holdout): count 4, within default 1, within exception 1, outside 2, mean time difference -0:10, mean villager difference -3',
            'alpha (calibration): count 4, within default 3, within exception 0, outside 1, mean time difference -0:10, mean villager difference +1.5',
            '',
            'By kind',
            'age: count 2, within default 1, within exception 0, outside 1, mean difference -0:05',
            'building: count 1, within default 0, within exception 0, outside 1, mean difference none',
            'tech: count 1, within default 0, within exception 1, outside 0, mean difference -0:30',
            'unit: count 1, within default 1, within exception 0, outside 0, mean difference 0:00',
            'villagers: count 2, within default 1, within exception 0, outside 1, mean difference -1',
            'gatherers: count 1, within default 1, within exception 0, outside 0, mean difference +2',
            'banked: count 1, mean difference +300',
        ])
    })

    it('has no line for a checkpoint kind that no guide has', () => {
        const alone = reportLines([second])
        expect(alone.slice(alone.indexOf('By kind') + 1).map((line) => line.split(':')[0])).toEqual(['age', 'unit', 'villagers', 'gatherers'])
    })
})
