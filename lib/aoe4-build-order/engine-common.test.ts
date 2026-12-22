import { describe, expect, it } from 'vitest'
import type { SnapshotEffect } from './data'
import { canAfford, canAffordHeld, costOf, heldNeed, markCompleted, modifiedCostOf, payCost, villagerWalkSeconds } from './engine-common'
import type { OverlayEffect } from './model'
import type { EngineState } from './simulate'
import { ABBASID, ENGLISH, editGameData, effectStateOf, researchedOf } from './test-helpers'

const cost = { food: 50, wood: 25, gold: 0, stone: 0 }

function engineState(resources: typeof cost): EngineState {
    return {
        resources: { ...resources },
        spent: { villagers: 0, military: 0, buildings: 3, research: 0 },
        time: 42,
        steps: [{ status: 'waiting' }, { status: 'in-progress', startedAt: 7 }],
    } as unknown as EngineState
}

describe('canAfford', () => {
    it('accepts a bank a hair under the cost and refuses one clearly under it', () => {
        expect(canAfford({ ...cost, food: cost.food - 5e-10 }, cost)).toBe(true)
        expect(canAfford({ ...cost, food: cost.food - 2e-9 }, cost)).toBe(false)
        expect(canAfford({ ...cost, wood: cost.wood - 2e-9 }, cost)).toBe(false)
    })
})

describe('heldNeed and canAffordHeld', () => {
    const hold = { food: 0, wood: 50, gold: 7, stone: 0 }

    it('adds every hold only on the resources the cost spends', () => {
        const reserve = { food: 100, wood: 150, gold: 0, stone: 9 }
        expect(heldNeed(cost, [reserve, undefined, hold])).toEqual({ food: 150, wood: 225, gold: 0, stone: 0 })
        expect(heldNeed(cost, [])).toEqual(cost)
    })

    it('leaves the house hold in the bank on the resources the payment spends', () => {
        const held = (resources: typeof cost, houseHold: typeof cost | undefined) => canAffordHeld({ ...engineState(resources), houseHold }, cost)
        expect(held({ ...cost, wood: 75 }, hold)).toBe(true)
        expect(held({ ...cost, wood: 74 }, hold)).toBe(false)
        expect(held({ ...cost, wood: 74 }, undefined)).toBe(true)
    })
})

describe('costOf', () => {
    it('scales every resource of the entry by the unit count', () => {
        const villager = ENGLISH.byBaseId.get('villager')![0]
        const { food, wood, gold, stone } = villager.costs
        expect(costOf(villager, 3)).toEqual({ food: food * 3, wood: wood * 3, gold: gold * 3, stone: stone * 3 })
    })

    const longbowman = ENGLISH.byId.get('longbowman-2')!
    const hallRow = longbowman.productionVariations!.find((row) => row.venue === 'council-hall')!.costs
    it.each([
        ['the producer row', 'council-hall', hallRow],
        ['the entry costs for a producer without a row', 'archery-range', longbowman.costs],
        ['the entry costs with no producer', undefined, longbowman.costs],
    ])('takes %s', (_, producer, costs) => {
        expect(costOf(longbowman, 2, producer)).toEqual({ food: costs.food * 2, wood: costs.wood * 2, gold: costs.gold * 2, stone: costs.stone * 2 })
    })
})

const costRow = (property: string, effect: string, value: number, select: SnapshotEffect['select']): OverlayEffect => ({
    property,
    select,
    effect,
    value,
    type: 'passive',
    grantedBy: 'civ',
    source: 'test',
    unverified: true,
})
const withRows = (rows: OverlayEffect[]) => editGameData((parts) => void parts.civData.effects.push(...rows))

describe('modifiedCostOf', () => {
    it('equals costOf for every English entry at every producer it can be paid at, with every tech researched and every building built', () => {
        const entries = [...ENGLISH.byId.values()]
        const everything = effectStateOf({
            age: 4,
            buildings: new Map(entries.filter((e) => e.type === 'building').map((e) => [e.baseId, 1])),
            researched: new Set(entries.map((e) => e.baseId)),
            researchedIds: new Set(entries.map((e) => e.id)),
        })
        for (const entry of entries) {
            for (const producer of new Set([undefined, ...entry.producedBy, ...(entry.productionVariations ?? []).map((row) => row.venue)])) {
                expect(modifiedCostOf(entry, 3, producer, everything), `${entry.id} at ${producer}`).toEqual(costOf(entry, 3, producer))
            }
        }
    })

    it('applies the change and then the multiplier to the per-unit cost, and scales the result by the unit count', () => {
        const game = withRows([costRow('foodCost', 'change', 10, { id: ['villager'] }), costRow('foodCost', 'multiply', 0.7, { id: ['villager'] })])
        const villager = game.byBaseId.get('villager')![0]
        expect(villager.costs.food).toBe(50)
        const cost = modifiedCostOf(villager, 3, undefined, effectStateOf({ data: game }))
        expect(cost.food).toBeCloseTo((50 + 10) * 0.7 * 3, 9)
        expect({ ...cost, food: 0 }).toEqual({ food: 0, wood: 0, gold: 0, stone: 0 })
    })

    it("takes a producer's row as the base the effects apply to", () => {
        const game = withRows([costRow('woodCost', 'multiply', 0.5, { id: ['longbowman'] })])
        const longbowman = game.byId.get('longbowman-2')!
        const row = longbowman.productionVariations!.find((r) => r.venue === 'council-hall')!.costs
        expect(row.wood).not.toBe(longbowman.costs.wood)
        expect(modifiedCostOf(longbowman, 2, 'council-hall', effectStateOf({ data: game, age: 2 }))).toEqual({
            food: row.food * 2,
            wood: row.wood * 0.5 * 2,
            gold: row.gold * 2,
            stone: row.stone * 2,
        })
    })

    it('floors a resource at 0 when a change exceeds its cost', () => {
        const game = withRows([costRow('foodCost', 'change', -80, { id: ['villager'] })])
        const villager = game.byBaseId.get('villager')![0]
        expect(modifiedCostOf(villager, 2, undefined, effectStateOf({ data: game }))).toEqual({ food: 0, wood: 0, gold: 0, stone: 0 })
    })

    describe('after Preservation of Knowledge', () => {
        const before = effectStateOf({ data: ABBASID })
        const after = effectStateOf({ data: ABBASID, ...researchedOf(['preservation-of-knowledge'], ABBASID) })

        it.each([
            ['a wing', 'economic-wing-1', 0.8],
            ['an ordinary technology costing wood and gold', 'wheelbarrow-1', 0.8],
            ['an ordinary technology costing food and gold', 'fertile-crescent-2', 0.8],
            ['an upgrade', 'elite-archers-4', 1],
            ['a unit', 'villager-1', 1],
            ['a building', 'house-1', 1],
        ])('discounts %s by the factor %s on food, wood and gold', (_, id, factor) => {
            const entry = ABBASID.byId.get(id)!
            expect(entry.costs.food + entry.costs.wood + entry.costs.gold).toBeGreaterThan(0)
            const raw = costOf(entry, 1)
            expect(modifiedCostOf(entry, 1, undefined, before)).toEqual(raw)
            const cost = modifiedCostOf(entry, 1, undefined, after)
            for (const kind of ['food', 'wood', 'gold'] as const) {
                expect(cost[kind], kind).toBeCloseTo(raw[kind] * factor, 9)
            }
        })
    })

    it('adds the entry type as a class for cost properties only', () => {
        const unitClass = [['unit']]
        const game = withRows([costRow('foodCost', 'multiply', 0.5, { class: unitClass }), costRow('moveSpeed', 'multiply', 2, { class: unitClass })])
        const villager = game.byBaseId.get('villager')![0]
        expect(villager.classes).not.toContain('unit')
        const state = effectStateOf({ data: game })
        expect(modifiedCostOf(villager, 1, undefined, state).food).toBe(25)
        expect(villagerWalkSeconds(state, 10)).toBe(10)
    })

    it('makes a villager cost 30 food after Fresh Foodstuffs and its raw 50 before', () => {
        const villager = ABBASID.byBaseId.get('villager')![0]
        const before = effectStateOf({ data: ABBASID })
        const after = effectStateOf({ data: ABBASID, ...researchedOf(['fresh-foodstuffs'], ABBASID) })
        expect(modifiedCostOf(villager, 1, 'capital-town-center', before).food).toBe(50)
        expect(modifiedCostOf(villager, 1, 'capital-town-center', after)).toEqual({ food: 30, wood: 0, gold: 0, stone: 0 })
    })

    describe('after Fertile Crescent', () => {
        const before = effectStateOf({ data: ABBASID })
        const after = effectStateOf({ data: ABBASID, ...researchedOf(['fertile-crescent'], ABBASID) })

        it.each([
            ['house', 0.7, 1],
            ['mill', 0.7, 1],
            ['lumber-camp', 0.7, 1],
            ['mining-camp', 0.7, 1],
            ['dock', 0.7, 1],
            ['town-center', 0.7, 0.7],
            ['farm', 1, 1],
        ])('makes a %s cost %s of its wood and %s of its stone and leaves its other resources', (baseId, woodFactor, stoneFactor) => {
            const entry = ABBASID.byBaseId.get(baseId)![0]
            expect(entry.costs.wood).toBeGreaterThan(0)
            if (stoneFactor !== 1) expect(entry.costs.stone).toBeGreaterThan(0)
            const raw = costOf(entry, 1)
            expect(modifiedCostOf(entry, 1, undefined, before)).toEqual(raw)
            const cost = modifiedCostOf(entry, 1, undefined, after)
            expect(cost.wood).toBeCloseTo(raw.wood * woodFactor, 9)
            expect(cost.stone).toBeCloseTo(raw.stone * stoneFactor, 9)
            expect({ ...cost, wood: 0, stone: 0 }).toEqual({ ...raw, wood: 0, stone: 0 })
        })

        it('makes a town center cost 280 wood and 210 stone, and 400 wood and 300 stone before it', () => {
            const townCenter = ABBASID.byBaseId.get('town-center')![0]
            expect(modifiedCostOf(townCenter, 1, undefined, before)).toMatchObject({ wood: 400, stone: 300 })
            expect(modifiedCostOf(townCenter, 1, undefined, after)).toMatchObject({ wood: 280, stone: 210 })
        })

        it.each([
            ['house', 35],
            ['town-center', 280],
            ['farm', 75],
        ])('makes a %s cost %s wood', (baseId, wood) => {
            expect(modifiedCostOf(ABBASID.byBaseId.get(baseId)![0], 1, undefined, after).wood).toBeCloseTo(wood, 9)
        })
    })
})

describe('payCost', () => {
    it('never leaves a resource below 0 and adds the four-resource sum to its category', () => {
        const state = engineState({ food: 50 - 5e-10, wood: 100, gold: 0, stone: 0 })
        payCost(state, cost, 'buildings')
        expect(state.resources).toEqual({ food: 0, wood: 75, gold: 0, stone: 0 })
        expect(state.spent).toEqual({ villagers: 0, military: 0, buildings: 78, research: 0 })
    })
})

describe('villagerWalkSeconds', () => {
    it('divides the walk by the villager move-speed multiplier', () => {
        expect(villagerWalkSeconds(effectStateOf(), 23)).toBe(23)
        expect(villagerWalkSeconds(effectStateOf(researchedOf(['wheelbarrow'])), 23)).toBeCloseTo(23 / 1.15, 12)
    })
})

describe('markCompleted', () => {
    it('stamps the current time and status on that step only', () => {
        const state = engineState(cost)
        markCompleted(state, 1)
        expect(state.steps[1]).toMatchObject({ status: 'completed', startedAt: 7, completedAt: 42 })
        expect(state.steps[0]).toEqual({ status: 'waiting' })
    })
})
