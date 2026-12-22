import { describe, expect, it } from 'vitest'
import type { BuildStart, BuildStep, SimulationResult, StepWaitDetail } from './model'
import { ABBASID, INFINITE_NODES, at, editGameData, run, sampleIndex, tierCountAt } from './test-helpers'
import type { Parts } from './test-helpers'

const plenty = { food: 20000, wood: 5000, gold: 10000, stone: 0 }
const sixSheep: BuildStart = { villagers: { sheep: 6 }, rally: 'sheep' }
const WITH_WISDOM = ['capital-town-center', 'house-of-wisdom', 'house', 'house']

interface Setup {
    age: number
    buildings?: string[]
    resources?: typeof plenty
    edit?: (parts: Parts) => void
}

// Abbasid data at an age, with no automatic villagers so only grants and produce steps add units.
function abbasid({ age, buildings = WITH_WISDOM, resources = plenty, edit = () => {} }: Setup) {
    return editGameData((parts) => {
        const start = parts.civData.startingState
        start.age.value = age
        start.buildings.value = buildings
        start.resources.value = resources
        parts.base.villagerTarget.value = 0
        edit(parts)
    }, ABBASID)
}

function simulate(setup: Setup, steps: BuildStep[], options: { durationSeconds?: number; start?: BuildStart } = {}): SimulationResult {
    const inputs = { autoHouses: false, nodeAmounts: INFINITE_NODES, durationSeconds: options.durationSeconds ?? 600 }
    return run(steps, { game: abbasid(setup), start: options.start ?? sixSheep, inputs })
}

const research = (tech: string, extra: Partial<Extract<BuildStep, { action: 'research' }>> = {}): BuildStep => ({ action: 'research', tech, ...extra })
const militaryWingWait: StepWaitDetail = { kind: 'research', tech: { baseId: 'military-wing', name: 'Military Wing' } }
const withoutTechRequires = (parts: Parts) => void delete parts.civData.techRequires

function countsAt(result: SimulationResult, t: number): Record<string, number> {
    const i = sampleIndex(result, t)
    return Object.fromEntries(result.unitsProduced.filter((s) => s.counts[i] > 0).map((s) => [s.unitId, s.counts[i]]))
}

describe('a research step whose tech requires an unresearched tech', () => {
    const result = simulate({ age: 2 }, [research('boot-camp')])

    it('waits on prerequisite for the wing, counting every second under the research detail', () => {
        expect(result.steps[0]).toMatchObject({ status: 'waiting', startedAt: null, waitingOn: 'prerequisite', waitingFor: militaryWingWait })
        expect(result.steps[0].waitDetails).toEqual([{ detail: militaryWingWait, seconds: 600 }])
        expect(result.steps[0].waitBreakdown).toEqual({ prerequisite: 600 })
    })

    it('stays waiting to the horizon, paying nothing, with only the step-stuck warning', () => {
        expect(result.warnings).toEqual([expect.objectContaining({ code: 'step-stuck', step: 0, waitingOn: 'prerequisite', at: 0 })])
        expect(result.spent.research.at(-1)).toBe(0)
    })

    it('waits on the wing, not the building, when no House of Wisdom is built', () => {
        const noWisdom = simulate({ age: 2, buildings: ['capital-town-center', 'house', 'house'] }, [research('boot-camp')])
        expect(noWisdom.steps[0].waitDetails).toEqual([{ detail: militaryWingWait, seconds: 600 }])
    })

    it('waits on the age, not the wing, while the age is not reached, even with the wing in research', () => {
        const dark = simulate({ age: 1 }, [research('military-wing', { trigger: at(2) }), research('boot-camp')])
        expect(dark.steps[0]).toMatchObject({ startedAt: 2, completedAt: 102 })
        expect(dark.steps[1].waitDetails).toEqual([{ detail: { kind: 'age', age: 2, landmark: { baseId: 'military-wing', name: 'Military Wing' } }, seconds: 100 }])
    })

    it('starts at the instant the wing in research completes, ending its wait there', () => {
        const released = simulate({ age: 2 }, [research('military-wing', { trigger: at(2) }), research('boot-camp')])
        expect(released.steps[0]).toMatchObject({ startedAt: 2, completedAt: 102 })
        expect(released.times).not.toContain(102)
        expect(released.steps[1]).toMatchObject({ armedAt: 2, startedAt: 102, waitSeconds: 100 })
        expect(released.steps[1].waitDetails).toEqual([{ detail: militaryWingWait, seconds: 100 }])
    })

    it('reserves nothing: a barracks order pays its next spearman though the bank then cannot cover the gated tech', () => {
        const bank = { food: 120, wood: 40, gold: 75, stone: 0 }
        const steps: BuildStep[] = [{ action: 'produce', producer: 'barracks', unit: 'spearman', count: 2 }, research('boot-camp')]
        const onStone: BuildStart = { villagers: { stone: 6 }, rally: 'stone' }
        const gated = simulate({ age: 2, buildings: [...WITH_WISDOM, 'barracks'], resources: bank }, steps, { durationSeconds: 60, start: onStone })
        expect(gated.steps[1].waitingFor).toEqual(militaryWingWait)
        expect(countsAt(gated, 30)).toEqual({ 'spearman-1': 2 })
        expect(gated.floating.food[sampleIndex(gated, 15)]).toBeLessThan(ABBASID.byId.get('boot-camp-2')!.costs.food)
    })
})

describe('a research step with no unmet requirement', () => {
    it.each<[string, BuildStep[]]>([
        ['a tech with no row', [research('textiles'), research('textiles', { trigger: at(40) })]],
        ['a gated tech whose wing is researched', [research('military-wing'), research('boot-camp', { trigger: at(150) }), research('textiles')]],
    ])('runs %s as it runs with techRequires removed from the data', (_, steps) => {
        const gated = simulate({ age: 2 }, steps)
        expect(gated.steps.every((s) => s.status === 'completed')).toBe(true)
        expect(gated).toEqual(simulate({ age: 2, edit: withoutTechRequires }, steps))
    })
})

describe('research grants', () => {
    it('adds 2 spearmen and 2 archers at the Military Wing completion instant, at the tiers resolveUnitEntry picks', () => {
        const result = simulate({ age: 1 }, [research('military-wing')])
        expect(result.steps[0]).toMatchObject({ startedAt: 0, completedAt: 100 })
        expect(countsAt(result, 95)).toEqual({})
        expect(countsAt(result, 100)).toEqual({ 'spearman-1': 2, 'archer-2': 2 })
        expect(result.spawnedPopulation[sampleIndex(result, 95)]).toBe(7)
        expect(result.spawnedPopulation[sampleIndex(result, 100)]).toBe(11)
    })

    it('spawns the units past supply and counts them in population, with no population wait for the grant', () => {
        const full = { units: { value: { scout: 4 }, source: 'test', unverified: true } }
        const edit = (parts: Parts) => void Object.assign(parts.civData.startingState, full)
        const steps: BuildStep[] = [research('military-wing'), { action: 'produce', producer: 'capital-town-center', unit: 'villager', count: 1 }]
        const result = simulate({ age: 1, buildings: ['capital-town-center', 'house-of-wisdom'], edit }, steps, { durationSeconds: 200 })
        expect(result.steps[0]).toMatchObject({ status: 'completed', completedAt: 100, waitBreakdown: {} })
        expect(countsAt(result, 100)).toEqual({ 'spearman-1': 2, 'archer-2': 2 })
        expect(result.steps[1].waitingFor).toEqual({ kind: 'population', needed: 1, used: 14, supply: 10 })
    })

    it.each<[string, number, Record<string, number>]>([
        ['the Feudal Age wing grants camel riders', 2, { 'camel-rider-3': 2 }],
        ['the Castle Age wing grants handcannoneers', 3, { 'handcannoneer-4': 3 }],
        ['the Imperial Age wing grants handcannoneers', 4, { 'handcannoneer-4': 3 }],
    ])('%s at the one entry of the unit for that age', (_, age, units) => {
        const result = simulate({ age }, [research('military-wing')])
        expect(countsAt(result, 95)).toEqual({})
        expect(countsAt(result, 100)).toEqual(units)
    })

    it('adds the Feudal Age camel riders at the instant the same completion advances the age to Castle', () => {
        const result = simulate({ age: 2 }, [research('military-wing')])
        expect(result.ages).toEqual([
            { age: 2, reachedAt: 0 },
            { age: 3, reachedAt: 100 },
        ])
        expect(tierCountAt(result, 'camel-rider-3', 95)).toBe(0)
        expect(tierCountAt(result, 'camel-rider-3', 100)).toBe(2)
    })

    it.each(['economic-wing', 'culture-wing', 'administration-wing', 'textiles'])('adds no unit for %s, which has no row', (tech) => {
        const result = simulate({ age: 2 }, [research(tech)])
        expect(result.steps[0].status).toBe('completed')
        expect(result.unitsProduced).toEqual([])
    })

    it('lets a later unit upgrade convert the granted units, the same on every run', () => {
        const targets = (parts: Parts) => void (parts.civData.upgradeTargets = { 'veteran-archers': { value: 'archer', source: 'test', unverified: true } })
        const setup: Setup = { age: 1, buildings: [...WITH_WISDOM, 'archery-range'], edit: targets }
        const steps = [research('military-wing'), research('culture-wing'), research('veteran-archers')]
        const result = simulate(setup, steps)
        expect(result.steps[2]).toMatchObject({ startedAt: 200, completedAt: 260 })
        expect(countsAt(result, 255)).toEqual({ 'spearman-1': 2, 'archer-2': 2 })
        expect(countsAt(result, 260)).toEqual({ 'spearman-1': 2, 'archer-3': 2 })
        expect(simulate(setup, steps)).toEqual(result)
    })
})
