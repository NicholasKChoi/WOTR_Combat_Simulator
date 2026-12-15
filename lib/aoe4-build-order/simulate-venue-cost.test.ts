import { describe, expect, it } from 'vitest'
import type { GameData } from './data'
import type { BuildStep, ResourceKind, SimulationResult } from './model'
import { at, countAt, noAutoVillagers, noneNegative, run, startingWith } from './test-helpers'
import type { Parts } from './test-helpers'

const DURATION = 120
const buildings = ['capital-town-center', 'archery-range', 'council-hall', 'house', 'house', 'house']
const plenty = { food: 5000, wood: 5000, gold: 5000, stone: 0 }

// No villagers gather and none are made, so the bank moves only by payments.
function noIncome(age: number, resources: Record<ResourceKind, number>, edit: (parts: Parts) => void = () => {}): GameData {
    return noAutoVillagers(
        startingWith(age, buildings, resources, (parts) => {
            const villagers = parts.civData.startingState.villagers.value
            Object.keys(villagers).forEach((node) => (villagers[node as keyof typeof villagers] = 0))
            edit(parts)
        }),
    )
}

function councilHallRow(parts: Parts, id: string) {
    const entry = parts.snapshot.units.find((e) => e.id === id)!
    return entry.productionVariations!.find((row) => row.venue === 'council-hall')!
}

const produce = (producer: string, unit: string, extra: Partial<Extract<BuildStep, { action: 'produce' }>> = {}): BuildStep => ({
    action: 'produce',
    producer,
    unit,
    ...extra,
})

function simulate(steps: BuildStep[], game: GameData): SimulationResult {
    return run(steps, { game, inputs: { durationSeconds: DURATION, autoHouses: false } })
}

const last = (values: number[]) => values[values.length - 1]
const spentMilitary = (result: SimulationResult) => last(result.spent.military)
const bank = (result: SimulationResult) => ({ food: last(result.floating.food), wood: last(result.floating.wood), gold: last(result.floating.gold) })

describe('a unit produced at a building with a production variation', () => {
    it('pays the council-hall row for a longbowman there and the entry cost for one from an archery range', () => {
        const game = noIncome(2, plenty)
        const entry = game.byId.get('longbowman-2')!
        const row = entry.productionVariations!.find((r) => r.venue === 'council-hall')!
        expect([row.costs.food, row.costs.wood]).not.toEqual([entry.costs.food, entry.costs.wood])
        const hall = simulate([produce('council-hall', 'longbowman', { count: 1 })], game)
        const range = simulate([produce('archery-range', 'longbowman', { count: 1 })], game)
        expect(spentMilitary(hall)).toBe(row.costs.food + row.costs.wood)
        expect(spentMilitary(range)).toBe(entry.costs.food + entry.costs.wood)
        expect(bank(hall).food - bank(range).food).toBe(entry.costs.food - row.costs.food)
        expect(bank(hall).wood - bank(range).wood).toBe(entry.costs.wood - row.costs.wood)
    })

    it('spends the row read from the data, not a fixed fraction of the entry cost', () => {
        const game = noIncome(2, plenty, (parts) => {
            const row = councilHallRow(parts, 'longbowman-2')
            row.costs.food = 7
            row.costs.wood = 11
        })
        const result = simulate([produce('council-hall', 'longbowman', { count: 1 })], game)
        expect(spentMilitary(result)).toBe(18)
        expect(bank(result)).toEqual({ food: plenty.food - 7, wood: plenty.wood - 11, gold: plenty.gold })
    })

    it('starts at once on a bank that covers the row but not the entry cost, with no wait and nothing negative', () => {
        const game = noIncome(2, { food: 36, wood: 45, gold: 0, stone: 0 })
        const entry = game.byId.get('longbowman-2')!
        expect(entry.costs.food > 36 && entry.costs.wood > 45).toBe(true)
        const result = simulate([produce('council-hall', 'longbowman', { count: 1 })], game)
        const { startedAt, waitSeconds } = result.steps[0]
        expect({ startedAt, waitSeconds, stuck: result.warnings.filter((w) => w.code === 'step-stuck') }).toEqual({ startedAt: 0, waitSeconds: 0, stuck: [] })
        noneNegative(result)
        expect(spentMilitary(result)).toBe(81)
        expect(bank(result)).toEqual({ food: 0, wood: 0, gold: 0 })
    })

    it('holds the row, not the entry cost, as the reserve of a council-hall step waiting on resources', () => {
        // The range's second crossbowman needs 80 food on top of the waiting longbowman's food reserve: 116 covers the
        // row's 36 but not the entry's 40. Wood 44 keeps the longbowman waiting either way.
        const game = noIncome(3, { food: 196, wood: 44, gold: 80, stone: 0 })
        const steps = [produce('archery-range', 'crossbowman', { count: 2 }), produce('council-hall', 'longbowman', { count: 1 })]
        const result = simulate(steps, game)
        expect(result.steps[1].startedAt).toBeNull()
        expect(countAt(result, 'crossbowman', DURATION)).toBe(2)
    })

    it('pays the row for every unit of a multi-count step at the council hall, the last on an exact bank', () => {
        const game = noIncome(2, { food: 3 * 36, wood: 3 * 45, gold: 0, stone: 0 })
        const result = simulate([produce('council-hall', 'longbowman', { count: 3 })], game)
        expect(countAt(result, 'longbowman', DURATION)).toBe(3)
        expect(spentMilitary(result)).toBe(3 * 81)
        expect(bank(result)).toEqual({ food: 0, wood: 0, gold: 0 })
    })

    it("keeps the entry's production time and popcap when the row lists others", () => {
        const game = noIncome(2, plenty, (parts) => {
            const row = councilHallRow(parts, 'longbowman-2')
            row.costs.time = 99
            row.costs.popcap = 5
        })
        const entry = game.byId.get('longbowman-2')!
        const result = simulate([produce('council-hall', 'longbowman', { count: 1 })], game)
        expect(result.steps[0]).toMatchObject({ startedAt: 0, completedAt: entry.costs.time })
        expect(last(result.spawnedPopulation) - result.spawnedPopulation[0]).toBe(entry.costs.popcap)
    })
})
