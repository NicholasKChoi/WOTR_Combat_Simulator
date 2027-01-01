import { describe, expect, it } from 'vitest'
import { MAX_FLOATING_AT_1200, PRODUCTION_FLOORS, productionChecks } from './production-floors'

const floors = { villager: 50, military: { spearman: 39, longbowman: 38 }, foodPerMinute: 490 }
const result = {
    gatherRates: { food: [0, 0, 600] },
    floating: { food: [0, 0, 10], wood: [0, 0, 20], gold: [0, 0, 30], stone: [0, 0, 40] },
}
const produced: Record<string, number> = { villager: 51, spearman: 40, longbowman: 41 }

// A change of game numbers retunes a build; it never lowers these.
const LOWEST_FLOORS = {
    'ENG Spear/Longbow into MAA/Crossbow': { villager: 61, spearman: 8, longbowman: 8, 'man-at-arms': 21, crossbowman: 13, 'food per minute': 780 },
    "ENG Knight/Longbow (King's Palace)": { villager: 61, longbowman: 36, knight: 23, 'food per minute': 1180 },
    'ENG 1TC': { villager: 50, spearman: 39, longbowman: 39, 'food per minute': 490 },
    'ENG 1TC Council Hall': { villager: 50, spearman: 60, longbowman: 60, 'food per minute': 900 },
}

describe('the floors and the cap', () => {
    it.each(Object.entries(LOWEST_FLOORS))('%s has each of its floors, none below its limit', (name, limits) => {
        const { villager, military, foodPerMinute } = PRODUCTION_FLOORS[name]
        const floors: Record<string, number | undefined> = { villager, ...military, 'food per minute': foodPerMinute }
        expect(Object.entries(limits).filter(([what, limit]) => (floors[what] ?? 0) < limit)).toEqual([])
    })

    it('lets no more than 2600 of a resource float', () => {
        expect(MAX_FLOATING_AT_1200).toBeLessThanOrEqual(2600)
    })
})

describe('productionChecks', () => {
    const { atLeast, atMost } = productionChecks(floors, result, 2, (unit) => produced[unit])

    it('pairs each produced unit count with its floor, then the food rate with its floor', () => {
        expect(atLeast).toEqual([
            ['villager', 51, 50],
            ['spearman', 40, 39],
            ['longbowman', 41, 38],
            ['food per minute', 600, 490],
        ])
    })

    it('pairs the floating amount of each resource at the sample with the shared cap', () => {
        expect(atMost).toEqual([
            ['floating food', 10, MAX_FLOATING_AT_1200],
            ['floating wood', 20, MAX_FLOATING_AT_1200],
            ['floating gold', 30, MAX_FLOATING_AT_1200],
            ['floating stone', 40, MAX_FLOATING_AT_1200],
        ])
    })
})
