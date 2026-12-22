import { describe, expect, it } from 'vitest'
import type { CivRules } from './civ-rules'
import type { GameData } from './data'
import { effectiveGatherRate } from './gather'
import type { BuildStart, BuildStep, OverlayEffect, ResourceKind, SimulationResult } from './model'
import { ABBASID, INFINITE_NODES, editGameData, effectStateOf, inputsFor, noneNegative, researchedOf, run } from './test-helpers'

const DURATION = 120
const NONE = { food: 0, wood: 0, gold: 0, stone: 0 }

const costRow = (property: string, baseId: string, effect: string, value: number): OverlayEffect => ({
    property,
    select: { id: [baseId] },
    effect,
    value,
    type: 'passive',
    grantedBy: 'civ',
    source: 'test',
    unverified: true,
})

// No starting villagers and none made unless autoVillagers, so the bank moves only by payments and the start's gatherers.
function quiet(
    from: GameData | undefined,
    age: number,
    buildings: string[],
    resources: Record<ResourceKind, number>,
    rows: OverlayEffect[],
    autoVillagers = false,
): GameData {
    return editGameData((parts) => {
        const start = parts.civData.startingState
        start.age.value = age
        start.buildings.value = buildings
        start.resources.value = resources
        const villagers = start.villagers.value
        Object.keys(villagers).forEach((node) => (villagers[node as keyof typeof villagers] = 0))
        if (!autoVillagers) parts.base.villagerTarget.value = 0
        parts.civData.effects.push(...rows)
    }, from)
}

const oneOnSheep: BuildStart = { villagers: { sheep: 1 }, rally: 'stone' }
const noneStart: BuildStart = { rally: 'stone' }

function simulate(steps: BuildStep[], game: GameData, start: BuildStart = noneStart, inputs: object = {}, rules?: CivRules): SimulationResult {
    return run(steps, { game, start, rules, inputs: { durationSeconds: DURATION, autoHouses: false, nodeAmounts: INFINITE_NODES, ...inputs } })
}

const last = (values: number[]) => values[values.length - 1]
const bank = (result: SimulationResult) => ({ food: last(result.floating.food), wood: last(result.floating.wood), gold: last(result.floating.gold), stone: last(result.floating.stone) })
const produce = (producer: string, unit: string, count?: number): BuildStep => ({ action: 'produce', producer, unit, ...(count === undefined ? {} : { count }) })
const build = (building: string, from: 'sheep' | 'stone' = 'sheep'): BuildStep => ({ action: 'build', building, from })
const research = (tech: string, at?: string): BuildStep => ({ action: 'research', tech, ...(at === undefined ? {} : { at }) })
const feudalEnglish = ['capital-town-center', 'barracks', 'mill', 'house', 'house', 'house']

describe('each payment path charges the modified cost', () => {
    it('a produce step pays the discounted unit on a bank that only covers the discount', () => {
        const rows = [costRow('foodCost', 'spearman', 'multiply', 0.5)]
        const steps = [produce('barracks', 'spearman', 1)]
        const funds = { ...NONE, food: 30, wood: 20 }
        expect(simulate(steps, quiet(undefined, 2, feudalEnglish, funds, [])).steps[0].startedAt).toBeNull()
        const result = simulate(steps, quiet(undefined, 2, feudalEnglish, funds, rows))
        expect(result.steps[0].startedAt).toBe(0)
        expect(last(result.spent.military)).toBe(50)
        expect(bank(result)).toEqual(NONE)
    })

    it('a default villager order pays the discounted villager', () => {
        const rows = [costRow('foodCost', 'villager', 'multiply', 0.6)]
        const funds = { ...NONE, food: 90 }
        expect(last(simulate([], quiet(undefined, 1, ['capital-town-center', 'house'], funds, [], true)).spent.villagers)).toBe(50)
        const result = simulate([], quiet(undefined, 1, ['capital-town-center', 'house'], funds, rows, true))
        expect(last(result.spent.villagers)).toBeCloseTo(90, 9)
        expect(bank(result).food).toBeCloseTo(0, 9)
    })

    it('a build step pays the discounted building', () => {
        const rows = [costRow('woodCost', 'barracks', 'multiply', 0.5)]
        const funds = { ...NONE, wood: 75 }
        expect(simulate([build('barracks')], quiet(undefined, 1, ['capital-town-center'], funds, []), oneOnSheep).steps[0].startedAt).toBeNull()
        const result = simulate([build('barracks')], quiet(undefined, 1, ['capital-town-center'], funds, rows), oneOnSheep)
        expect(result.steps[0].startedAt).toBe(0)
        expect(last(result.spent.buildings)).toBe(75)
        expect(bank(result).wood).toBe(0)
    })

    it('an auto-house start pays the discounted house', () => {
        const rows = [costRow('woodCost', 'house', 'multiply', 0.5)]
        const funds = { ...NONE, food: 1000, wood: 25 }
        const start: BuildStart = { villagers: { sheep: 9 }, rally: 'sheep' }
        const inputs = { autoHouses: true, houseBuilderSource: 'sheep' }
        const raw = simulate([], quiet(undefined, 1, ['capital-town-center'], funds, [], true), start, inputs)
        expect(last(raw.spent.buildings)).toBe(0)
        const result = simulate([], quiet(undefined, 1, ['capital-town-center'], funds, rows, true), start, inputs)
        expect(last(result.spent.buildings)).toBe(25)
        expect(bank(result).wood).toBe(0)
    })

    it('a research step after Preservation of Knowledge pays 80% of the later tech', () => {
        const funds = { food: 100, wood: 100, gold: 300, stone: 0 }
        const game = quiet(ABBASID, 2, ['capital-town-center', 'house-of-wisdom', 'house'], funds, [])
        const result = simulate([research('preservation-of-knowledge'), research('fertile-crescent')], game)
        expect(result.steps.map((s) => s.status)).toEqual(['completed', 'completed'])
        expect(last(result.spent.research)).toBeCloseTo(100 + 0.8 * 100, 9)
        const after = bank(result)
        expect(after.food).toBeCloseTo(100 - 20, 9)
        expect(after.wood).toBeCloseTo(100 - 25, 9)
        expect(after.gold).toBeCloseTo(300 - 75 - 60, 9)
    })

    it('a cost floored at 0 is paid as nothing and leaves the bank unchanged', () => {
        const rows = [costRow('foodCost', 'villager', 'change', -80)]
        const result = simulate([], quiet(undefined, 1, ['capital-town-center', 'house'], NONE, rows, true))
        expect(result.unitsProduced.some((u) => u.baseId === 'villager' && last(u.counts) > 0)).toBe(true)
        expect(last(result.spent.villagers)).toBe(0)
        expect(result.floating.food.every((v) => v === 0)).toBe(true)
        noneNegative(result)
    })
})

describe('the reserve of a waiting step is its modified cost', () => {
    // A spearman order pays once at the step, then again only when the bank covers a spearman plus the reserve of
    // the next step, which waits on gold or stone the bank never gets in time; the one villager mines stone.
    it.each([
        ['produce', produce('barracks', 'man-at-arms'), costRow('foodCost', 'man-at-arms', 'multiply', 0.5), { food: 60 + 60 + 45, wood: 1000 }],
        ['build', build('town-center', 'stone'), costRow('woodCost', 'town-center', 'multiply', 0.5), { food: 1000, wood: 20 + 20 + 200 }],
        ['research', research('wheelbarrow', 'mill'), costRow('woodCost', 'wheelbarrow', 'multiply', 0.5), { food: 1000, wood: 20 + 20 + 25 }],
    ])('of a %s step is what a spearman order leaves in the bank', (_, waiting, row, funds) => {
        const steps = [produce('barracks', 'spearman'), waiting]
        const spearmen = (rows: OverlayEffect[]) => {
            const result = simulate(steps, quiet(undefined, 2, feudalEnglish, { ...NONE, ...funds }, rows), { villagers: { stone: 1 }, rally: 'stone' })
            expect(result.steps[1].startedAt).toBeNull()
            return last(result.spent.military) / 80
        }
        expect(spearmen([])).toBe(1)
        expect(spearmen([row])).toBe(2)
    })
})

describe('the need of an unaffordable order is its modified cost', () => {
    it('pays a villager the instant the income covers the discounted cost', () => {
        const payTimes = (rows: OverlayEffect[]) => {
            const times: number[] = []
            const rules: CivRules = { productionModifier: (seconds, ctx) => (times.push(ctx.time), seconds) }
            simulate([], quiet(undefined, 1, ['capital-town-center', 'house'], NONE, rows, true), { villagers: { sheep: 6 }, rally: 'stone' }, {}, rules)
            return times
        }
        const raw = payTimes([])[0]
        expect(raw).toBeGreaterThan(0)
        expect(payTimes([costRow('foodCost', 'villager', 'multiply', 0.6)])[0]).toBeCloseTo(raw * 0.6, 6)
    })
})

describe('a cost tech completing while a step waits on resources', () => {
    it('starts the step at the completion instant when the bank covers the new price but not the old one', () => {
        const funds = { food: 100, wood: 35, gold: 100, stone: 0 }
        const game = quiet(ABBASID, 2, ['capital-town-center', 'house-of-wisdom', 'house'], funds, [])
        expect(game.byBaseId.get('mill')![0].costs.wood).toBeGreaterThan(funds.wood)
        expect(simulate([build('mill')], game, oneOnSheep).steps[0].startedAt).toBeNull()
        const result = simulate([research('fertile-crescent'), build('mill')], game, oneOnSheep)
        const done = result.steps[0].completedAt!
        expect(done).toBeGreaterThan(0)
        expect(result.steps[1]).toMatchObject({ armedAt: 0, startedAt: done, waitSeconds: done, waitBreakdown: { resources: done } })
        expect(bank(result).wood).toBeCloseTo(0, 9)
    })
})

describe('Agriculture', () => {
    const inputs = inputsFor(ABBASID)
    const before = effectStateOf({ data: ABBASID })
    const after = effectStateOf({ data: ABBASID, ...researchedOf(['agriculture'], ABBASID) })

    it('raises the farm rate through its base rate only, by the trip-cycle formula', () => {
        const farm = ABBASID.base.gatherNodes.farm
        const capacity = farm.capacity.value
        const cycle = capacity / (farm.rate.value * 1.15) + inputs.trips.farm.walkSecondsTownCenter + inputs.trips.farm.dropOffSeconds
        expect(effectiveGatherRate('farm', after, inputs)).toBeCloseTo(capacity / cycle, 12)
        expect(effectiveGatherRate('farm', after, inputs)).toBeGreaterThan(effectiveGatherRate('farm', before, inputs))
    })

    it.each(['berry', 'sheep'] as const)('leaves the %s rate unchanged', (node) => {
        expect(effectiveGatherRate(node, after, inputs)).toBe(effectiveGatherRate(node, before, inputs))
    })
})
