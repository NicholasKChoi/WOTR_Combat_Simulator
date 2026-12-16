import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { listBuilds } from './builds'
import { NO_CIV_RULES, civRules } from './civ-rules'
import type { CivData, GameData } from './data'
import { effectiveGatherRate } from './gather'
import type { BuildStart, BuildStep, GatherNodeId, SimInputs, SimulationResult, StepTiming } from './model'
import { FINITE_GATHER_NODES } from './model'
import { SIM_INPUT_BOUNDS } from './schema'
import { SAMPLE_SECONDS, accrueWait, addBuildingInstance, simulateBuildOrder, stepHandlers } from './simulate'
import type { BuildingInstance, EngineState, RallySource, StepStart } from './simulate'
import { ENGLISH, INFINITE_NODES, at, buildOrder, countAt, editGameData, inputsFor, noAutoVillagers, run, sampleIndex, series, withHandler } from './test-helpers'
import type { Parts } from './test-helpers'

const data = ENGLISH
const inputs = inputsFor(data)

function rateOf(node: GatherNodeId, game: GameData, simInputs: SimInputs, buildings = ['capital-town-center']): number {
    const state = { data: game, age: 1, buildings: new Map(buildings.map((b) => [b, 1])), researched: new Set<string>(), researchedIds: new Set<string>(), coverage: simInputs.influenceCoverage }
    return effectiveGatherRate(node, state, simInputs)
}

function withStart(parts: Parts, edit: (start: CivData['startingState']) => void) {
    edit(parts.civData.startingState)
}

const r = rateOf('sheep', data, inputs)
const woodRate = rateOf('wood', data, inputs)
const vils = (count: number) => ({ kind: 'villagers' as const, count })

describe('resources never go negative and waits are reported', () => {
    const barracks = editGameData((parts) =>
        withStart(parts, (start) => {
            start.buildings.value = ['capital-town-center', 'barracks']
            start.resources.value = { food: 0, wood: 200, gold: 100, stone: 0 }
        }),
    )
    const result = run(
        [
            { action: 'produce', producer: 'barracks', unit: 'man-at-arms', count: 1 },
            { action: 'rally', producer: 'capital-town-center', to: 'sheep', trigger: vils(7) },
        ],
        { game: barracks },
    )
    const [step] = result.steps

    it('keeps every floating value at or above zero', () => {
        for (const values of Object.values(result.floating)) {
            values.forEach((v) => expect(v).toBeGreaterThanOrEqual(0))
        }
    })

    const withBarracksAndFood = (food: number) =>
        editGameData((parts) =>
            withStart(parts, (start) => {
                start.buildings.value = ['capital-town-center', 'barracks']
                start.resources.value = { food, wood: 200, gold: 0, stone: 0 }
            }),
        )

    it('pays the first villager at 50 food while the step waits on its 90 food', () => {
        expect(step.armedAt).toBe(0)
        expect(step.startedAt).toBeGreaterThan((90 + 50) / (6 * r))
        expect(step.waitSeconds).toBeGreaterThan(0)
        expect(step.waitSeconds).toBeCloseTo(step.startedAt! - step.armedAt!, 9)
        expect(countAt(result, 'villager', 35)).toBe(1)
        expect(step.startedAt).toBeGreaterThan(35)
    })

    it('completes the step 14.65 s after it starts', () => {
        expect(step.completedAt).toBeCloseTo(step.startedAt! + 14.65, 6)
    })

    it('lets the villager order keep paying while food stays above the step reserve', () => {
        const goldless = withBarracksAndFood(200)
        const blocked = run([{ action: 'produce', producer: 'barracks', unit: 'man-at-arms', count: 1 }], { game: goldless })
        expect(blocked.steps[0].status).toBe('waiting')
        expect(countAt(blocked, 'villager', 20)).toBe(1)
        expect(countAt(blocked, 'villager', 40)).toBe(2)
        expect(blocked.floating.food[0]).toBeCloseTo(150, 9)
    })

    it('pays a villager even when it drops food below the reserve', () => {
        const lean = withBarracksAndFood(120)
        const blocked = run([{ action: 'produce', producer: 'barracks', unit: 'man-at-arms', count: 1 }], { game: lean })
        expect(blocked.steps[0].status).toBe('waiting')
        expect(blocked.floating.food[0]).toBeCloseTo(70, 9)
        expect(countAt(blocked, 'villager', 20)).toBe(1)
    })

    it('holds a scout payment until food stays at or above the reserve afterwards', () => {
        const lean = withBarracksAndFood(120)
        const blocked = run(
            [
                { action: 'produce', producer: 'capital-town-center', unit: 'scout' },
                { action: 'produce', producer: 'barracks', unit: 'man-at-arms', count: 1 },
            ],
            { game: lean },
        )
        expect(blocked.steps[1].status).toBe('waiting')
        expect(blocked.floating.food[0]).toBeCloseTo(55, 9)
        const above = blocked.floating.food.findIndex((food) => food >= 90)
        expect(above).toBeGreaterThan(0)
        expect(countAt(blocked, 'scout', 60)).toBeGreaterThan(1)
        blocked.floating.food.slice(above).forEach((food) => expect(food).toBeGreaterThanOrEqual(90 - 1e-9))
    })
})

describe('payment', () => {
    const starved = (food: number) =>
        editGameData((parts) =>
            withStart(parts, (start) => {
                start.resources.value = { food, wood: 0, gold: 0, stone: 0 }
            }),
        )

    it('never pays a unit short of its cost', () => {
        const result = run([], { game: starved(49.5), start: { rally: 'sheep', villagers: {} } })
        expect(result.unitsProduced).toEqual([])
        expect(result.floating.food.every((food) => food === 49.5)).toBe(true)
    })

    it('starts a step before an order payment at the same instant', () => {
        const result = run([{ action: 'produce', producer: 'capital-town-center', unit: 'scout', count: 1 }], { game: starved(65), start: { rally: 'sheep', villagers: {} } })
        expect(result.unitsProduced.map((u) => u.baseId)).toEqual(['scout'])
        expect(result.floating.food[0]).toBe(0)
    })

    it('adds every payment to the spend total of its category', () => {
        const rich = editGameData((parts) =>
            withStart(parts, (start) => {
                start.buildings.value = ['capital-town-center', 'barracks', 'mill']
                start.resources.value = { food: 5000, wood: 5000, gold: 5000, stone: 5000 }
            }),
        )
        const total = (baseId: string) => {
            const { food, wood, gold, stone } = rich.byBaseId.get(baseId)![0].costs
            return food + wood + gold + stone
        }
        let spent!: EngineState['spent']
        let houses!: number
        let result!: SimulationResult
        withHandler(
            'rally',
            (_step, _index, state) => {
                spent = { ...state.spent }
                houses = state.buildings.get('house')!
                return { started: true }
            },
            () => {
                result = run(
                    [
                        { action: 'produce', producer: 'barracks', unit: 'man-at-arms', count: 1 },
                        { action: 'build', building: 'house', builders: 1, from: 'sheep' },
                        { action: 'research', tech: 'wheelbarrow' },
                        { action: 'pause', producer: 'capital-town-center', trigger: at(300) },
                        { action: 'rally', producer: 'capital-town-center', to: 'sheep', trigger: at(450) },
                    ],
                    { game: rich },
                )
            },
        )
        const villagers = countAt(result, 'villager', 450)
        expect(villagers).toBeGreaterThan(0)
        expect(houses).toBeGreaterThan(1)
        expect(spent).toEqual({
            villagers: total('villager') * villagers,
            military: total('man-at-arms'),
            buildings: total('house') * houses,
            research: total('wheelbarrow'),
        })
    })
})

describe('determinism', () => {
    it('gives deeply equal results for the same input, with a mid-game rally and a start split', () => {
        const steps: BuildStep[] = [{ action: 'rally', producer: 'capital-town-center', to: 'wood', trigger: at(65) }]
        const start: BuildStart = { rally: 'sheep', villagers: { sheep: 4, wood: 2 } }
        expect(run(steps, { start })).toEqual(run(steps, { start }))
        expect(run(steps)).toEqual(run(steps))
    })

    it('places a start split at t=0 with no walk', () => {
        const result = run([], { start: { rally: 'sheep', villagers: { sheep: 4, wood: 2 } } })
        expect(result.gatherRates.food[0]).toBeCloseTo(4 * r * 60, 9)
        expect(result.gatherRates.wood[0]).toBeCloseTo(2 * woodRate * 60, 9)
    })

    it('does not mutate the order, the inputs or the game data', () => {
        const order = buildOrder([{ action: 'produce', producer: 'capital-town-center', unit: 'villager', count: 2, rally: 'wood' }], {
            rally: 'sheep',
            villagers: { sheep: 6 },
        })
        const simInputs = inputsFor(data)
        const before = structuredClone({ order, simInputs, civData: data.civData, base: data.base })
        simulateBuildOrder(order, data, simInputs)
        expect({ order, simInputs, civData: data.civData, base: data.base }).toEqual(before)
    })

    it('reads no clock or random source', () => {
        for (const file of ['simulate.ts', 'civ-rules.ts', 'engine-common.ts']) {
            expect(readFileSync(join(__dirname, file), 'utf8')).not.toMatch(/Math\.random|Date\.now|new Date|performance\.now/)
        }
    })
})

describe('default English start', () => {
    const result = run([], { inputs: { autoHouses: false } })
    const villagers = series(result, 'villager')

    it('pays villagers at 0, 20 and 40 until supply 10 blocks the fourth', () => {
        expect(countAt(result, 'villager', 15)).toBe(0)
        expect(countAt(result, 'villager', 20)).toBe(1)
        expect(countAt(result, 'villager', 40)).toBe(2)
        expect(countAt(result, 'villager', 60)).toBe(3)
        expect(countAt(result, 'villager', 120)).toBe(3)
        expect(villagers[villagers.length - 1]).toBe(3)
    })

    it('excludes walking villagers from the gather rate', () => {
        expect(result.gatherRates.food[sampleIndex(result, 20)]).toBeCloseTo(6 * r * 60, 9)
        expect(result.gatherRates.food[sampleIndex(result, 25)]).toBeCloseTo(7 * r * 60, 9)
    })

    it('reads t=0 after the villager payment at 0', () => {
        expect(result.floating.food[0]).toBeCloseTo(150, 9)
        expect(result.floating.wood[0]).toBe(200)
    })

    it('counts the starting scout in population but not in unitsProduced', () => {
        expect(result.unitsProduced.map((u) => u.baseId)).toEqual(['villager'])
        const scoutless = editGameData((parts) =>
            withStart(parts, (start) => {
                start.units.value = {}
            }),
        )
        expect(countAt(run([], { game: scoutless }), 'villager', 80)).toBe(4)
    })
})

describe('triggers', () => {
    it('arms a time trigger at its time', () => {
        const result = run([{ action: 'rally', producer: 'capital-town-center', to: 'wood', trigger: at(30) }])
        expect(result.steps[0].armedAt).toBe(30)
    })

    it('arms a villagers trigger at the spawn that makes that many alive', () => {
        const result = run([{ action: 'rally', producer: 'capital-town-center', to: 'wood', trigger: vils(8) }])
        expect(result.steps[0].armedAt).toBe(40)
    })

    it('leaves a step behind an unstarted step not reached and the blocker waiting', () => {
        const starved = editGameData((parts) =>
            withStart(parts, (start) => {
                start.resources.value = { food: 0, wood: 0, gold: 0, stone: 0 }
            }),
        )
        const result = run(
            [
                { action: 'produce', producer: 'capital-town-center', unit: 'villager', count: 1 },
                { action: 'rally', producer: 'capital-town-center', to: 'wood' },
            ],
            { game: starved, start: { rally: 'sheep', villagers: {} } },
        )
        expect(result.steps[0]).toMatchObject({ status: 'waiting', armedAt: 0, startedAt: null })
        expect(result.steps[1]).toMatchObject({ status: 'not-reached', armedAt: null })
    })
})

describe('same instant', () => {
    it('routes the villager spawning at the rally time', () => {
        const result = run([{ action: 'rally', producer: 'capital-town-center', to: 'wood', trigger: at(20) }])
        expect(result.gatherRates.wood[sampleIndex(result, 20)]).toBe(0)
        expect(result.gatherRates.wood[sampleIndex(result, 25)]).toBeCloseTo(woodRate * 60, 9)
        expect(result.gatherRates.food[sampleIndex(result, 25)]).toBeCloseTo(6 * r * 60, 9)
    })

    it('routes the villager after the one that met a villagers trigger', () => {
        const result = run([{ action: 'rally', producer: 'capital-town-center', to: 'wood', trigger: vils(7) }], { inputs: { autoHouses: false } })
        expect(result.gatherRates.food[sampleIndex(result, 25)]).toBeCloseTo(7 * r * 60, 9)
        expect(result.gatherRates.wood[sampleIndex(result, 25)]).toBe(0)
        expect(result.gatherRates.wood[sampleIndex(result, 45)]).toBeCloseTo(woodRate * 60, 9)
        expect(result.gatherRates.food[sampleIndex(result, 45)]).toBeCloseTo(7 * r * 60, 9)
    })
})

describe('rally scope', () => {
    const towns = editGameData((parts) =>
        withStart(parts, (start) => {
            start.buildings.value = ['capital-town-center', 'town-center', 'town-center']
        }),
    )

    function probe(steps: BuildStep[], game = towns): { state: EngineState; result: SimulationResult; seen: unknown[] } {
        let state: EngineState | undefined
        let result: SimulationResult | undefined
        const seen: unknown[] = []
        withHandler(
            'move',
            (_step, _index, s) => {
                state = s
                seen.push(structuredClone({ held: s.heldRallies, defaults: s.rallyDefaults, towns: (s.instances.get('town-center') ?? []).map((i) => i.rally) }))
                return { started: true }
            },
            () => {
                withHandler(
                    'build',
                    (step, _index, s) => {
                        addBuildingInstance(s, step.building)
                        return { started: true }
                    },
                    () => {
                        result = run(steps, { game })
                    },
                )
            },
        )
        return { state: state!, result: result!, seen }
    }

    const look: BuildStep = { action: 'move', count: 0, from: 'sheep', to: 'sheep' }
    const rallies = (state: EngineState, baseId: string) => state.instances.get(baseId)!.map((i: BuildingInstance) => i.rally?.node)

    it('changes only the named instance', () => {
        const { state, result } = probe([{ action: 'rally', producer: 'town-center', instance: 1, to: 'wood' }, look])
        expect(rallies(state, 'town-center')).toEqual(['wood', 'sheep'])
        expect(rallies(state, 'capital-town-center')).toEqual(['sheep'])
        expect(state.rallyDefaults.size).toBe(0)
        expect(result.gatherRates.wood[sampleIndex(result, 25)]).toBeCloseTo(woodRate * 60, 9)
    })

    it('changes every instance and the default when no instance is named', () => {
        const { state } = probe([{ action: 'rally', producer: 'town-center', to: 'gold' }, look])
        expect(rallies(state, 'town-center')).toEqual(['gold', 'gold'])
        expect(rallies(state, 'capital-town-center')).toEqual(['sheep'])
        expect(state.rallyDefaults.get('town-center')).toEqual({ node: 'gold', walkSeconds: undefined })
    })

    it('holds a rally for an unbuilt instance, then new instances take held, then default, then start.rally', () => {
        const { state, seen } = probe(
            [
                { action: 'rally', producer: 'town-center', instance: 2, to: 'wood' },
                look,
                { action: 'build', building: 'town-center', from: 'sheep' },
                { action: 'build', building: 'town-center', from: 'sheep' },
                look,
                { action: 'rally', producer: 'town-center', to: 'gold' },
                { action: 'build', building: 'town-center', from: 'sheep' },
            ],
            data,
        )
        expect(seen[0]).toEqual({ held: new Map([['town-center', new Map([[2, { node: 'wood', walkSeconds: undefined }]])]]), defaults: new Map(), towns: [] })
        const second = seen[1] as { held: Map<string, Map<number, RallySource>>; towns: RallySource[] }
        expect(second.towns.map((s) => s.node)).toEqual(['sheep', 'wood'])
        expect(second.held.get('town-center')!.size).toBe(0)
        expect(rallies(state, 'town-center')).toEqual(['gold', 'gold', 'gold'])
        expect(state.instances.get('town-center')!.map((i) => i.order)).toEqual([0, 0, 0].map(() => ({ step: null, unit: 'villager', remaining: null })))
    })

    it('prefers a held rally over the baseId default', () => {
        const { state } = probe(
            [
                { action: 'rally', producer: 'town-center', to: 'gold' },
                { action: 'rally', producer: 'town-center', instance: 2, to: 'wood' },
                { action: 'build', building: 'town-center', from: 'sheep' },
                { action: 'build', building: 'town-center', from: 'sheep' },
                look,
            ],
            data,
        )
        expect(rallies(state, 'town-center')).toEqual(['gold', 'wood'])
    })

    it('lets a later baseId-wide rally override one held for an unbuilt instance', () => {
        const { state } = probe(
            [
                { action: 'rally', producer: 'town-center', instance: 2, to: 'wood' },
                { action: 'rally', producer: 'town-center', to: 'gold' },
                { action: 'build', building: 'town-center', from: 'sheep' },
                { action: 'build', building: 'town-center', from: 'sheep' },
                look,
            ],
            data,
        )
        expect(rallies(state, 'town-center')).toEqual(['gold', 'gold'])
    })

    it('sets the standing rally from a villager produce with rally', () => {
        const { state, result } = probe([{ action: 'produce', producer: 'capital-town-center', unit: 'villager', rally: 'wood', trigger: at(10) }, look], data)
        expect(rallies(state, 'capital-town-center')).toEqual(['wood'])
        expect(state.rallyDefaults.get('capital-town-center')?.node).toBe('wood')
        // The step waits for the villager paid at 0 (spawning at 20), so the first villager sent to wood spawns at 40.
        expect(result.gatherRates.wood[sampleIndex(result, 25)]).toBe(0)
        expect(result.gatherRates.wood[sampleIndex(result, 45)]).toBeCloseTo(woodRate * 60, 9)
    })

    it('completes a rally step the instant it arms', () => {
        const result = run([{ action: 'rally', producer: 'capital-town-center', to: 'wood', trigger: at(30) }])
        expect(result.steps[0]).toEqual({ step: 0, source: 0, copy: 1, status: 'completed', armedAt: 30, startedAt: 30, completedAt: 30, skippedAt: null, waitSeconds: 0, waitingOn: null, waitBreakdown: {}, waitingFor: null, waitDetails: [] })
    })

    it('walks (walkSeconds ?? inputs.walkSeconds) / moveSpeedMultiplier', () => {
        const fast = editGameData((parts) => {
            parts.civData.effects.push({ property: 'moveSpeed', select: { id: ['villager'] }, effect: 'multiply', value: 2, type: 'passive', grantedBy: 'civ', source: 'test', unverified: true })
        })
        const fastWood = rateOf('wood', fast, inputsFor(fast))
        const routed = run([{ action: 'rally', producer: 'capital-town-center', to: 'wood', walkSeconds: 20 }], { game: fast, inputs: { autoHouses: false } })
        expect(routed.gatherRates.wood[sampleIndex(routed, 25)]).toBe(0)
        expect(routed.gatherRates.wood[sampleIndex(routed, 30)]).toBeCloseTo(fastWood * 60, 9)
        const slow = run([{ action: 'rally', producer: 'capital-town-center', to: 'wood', walkSeconds: 20 }], { inputs: { autoHouses: false } })
        expect(slow.gatherRates.wood[sampleIndex(slow, 35)]).toBe(0)
        expect(slow.gatherRates.wood[sampleIndex(slow, 40)]).toBeCloseTo(woodRate * 60, 9)
        const base = run([{ action: 'rally', producer: 'capital-town-center', to: 'wood' }], { game: fast, inputs: { walkSeconds: 10, autoHouses: false } })
        expect(base.gatherRates.wood[sampleIndex(base, 20)]).toBe(0)
        expect(base.gatherRates.wood[sampleIndex(base, 25)]).toBeCloseTo(fastWood * 60, 9)
    })
})

describe('switch and pause', () => {
    it('waits for the villager in production, charges nothing before it starts, then trains the scout and resumes villagers at its spawn', () => {
        const result = run([{ action: 'produce', producer: 'capital-town-center', unit: 'scout', count: 1, trigger: at(10) }])
        expect(result.floating.food[sampleIndex(result, 10)]).toBeCloseTo(150 + 6 * r * 10, 9)
        expect(countAt(result, 'villager', 20)).toBe(1)
        expect(countAt(result, 'scout', 40)).toBe(0)
        expect(countAt(result, 'scout', 45)).toBe(1)
        expect(result.unitsProduced.map((u) => u.baseId)).toEqual(['villager', 'scout'])
        expect(result.steps[0]).toMatchObject({ status: 'completed', startedAt: 20, completedAt: 43 })
        // Villagers resume when the scout spawns at 43: 63, 83 and 103.
        expect(countAt(result, 'villager', 120)).toBe(4)
    })

    it('pauses at once, lets the paid villager spawn and pays no more', () => {
        const result = run([{ action: 'pause', producer: 'capital-town-center', trigger: at(10) }], { game: noAutoVillagers() })
        expect(result.steps[0]).toEqual({ step: 0, source: 0, copy: 1, status: 'completed', armedAt: 10, startedAt: 10, completedAt: 10, skippedAt: null, waitSeconds: 0, waitingOn: null, waitBreakdown: {}, waitingFor: null, waitDetails: [] })
        expect(countAt(result, 'villager', 20)).toBe(0)
        expect(countAt(result, 'villager', 120)).toBe(0)
        const counted = run([{ action: 'produce', producer: 'capital-town-center', unit: 'villager' }, { action: 'pause', producer: 'capital-town-center', trigger: at(10) }], { game: noAutoVillagers() })
        expect(countAt(counted, 'villager', 20)).toBe(1)
        expect(countAt(counted, 'villager', 120)).toBe(1)
    })

    it('goes back to villagers after a pause while fewer than villagerTarget exist', () => {
        const result = run([{ action: 'pause', producer: 'capital-town-center', trigger: at(10) }])
        expect(countAt(result, 'villager', 120)).toBe(6)
    })

    it('treats a pause of a missing instance as a completed no-op that is not held', () => {
        let order: unknown
        withHandler(
            'build',
            (step, _index, s) => {
                order = addBuildingInstance(s, step.building).order
                return { started: true }
            },
            () => {
                const result = run([
                    { action: 'pause', producer: 'capital-town-center', instance: 2 },
                    { action: 'pause', producer: 'town-center' },
                    { action: 'build', building: 'town-center', from: 'sheep' },
                ])
                expect(result.steps[0].status).toBe('completed')
                expect(result.steps[1].status).toBe('completed')
                expect(countAt(result, 'villager', 60)).toBeGreaterThan(3)
            },
        )
        expect(order).toEqual({ step: null, unit: 'villager', remaining: null })
    })
})

describe('completion', () => {
    it('completes a counted produce at its last spawn', () => {
        const result = run([{ action: 'produce', producer: 'capital-town-center', unit: 'villager', count: 2 }], { game: noAutoVillagers() })
        expect(result.steps[0]).toMatchObject({ status: 'completed', startedAt: 0, completedAt: 40 })
        expect(countAt(result, 'villager', 40)).toBe(2)
        expect(countAt(result, 'villager', 120)).toBe(2)
    })

    it('leaves a continuous produce in progress, and completes it when a later pause replaces it', () => {
        const continuous: BuildStep = { action: 'produce', producer: 'capital-town-center', unit: 'villager' }
        expect(run([continuous]).steps[0].status).toBe('in-progress')
        const paused = run([continuous, { action: 'pause', producer: 'capital-town-center', trigger: at(30) }], { game: noAutoVillagers() })
        expect(paused.steps[0]).toMatchObject({ status: 'completed', completedAt: 30 })
        expect(countAt(paused, 'villager', 40)).toBe(2)
        expect(countAt(paused, 'villager', 120)).toBe(2)
    })

    it('completes a continuous produce when a later produce on the same producer starts', () => {
        const result = run([
            { action: 'produce', producer: 'capital-town-center', unit: 'villager' },
            { action: 'produce', producer: 'capital-town-center', unit: 'scout', count: 1, trigger: at(30) },
        ])
        expect(result.steps[0]).toMatchObject({ status: 'completed', completedAt: 40 })
        expect(result.steps[1]).toMatchObject({ status: 'completed', completedAt: 63 })
    })
})

describe('produce waits', () => {
    it('waits for a targeted instance that does not exist and blocks later steps', () => {
        const result = run([
            { action: 'produce', producer: 'capital-town-center', instance: 2, unit: 'villager' },
            { action: 'rally', producer: 'capital-town-center', to: 'wood' },
        ])
        expect(result.steps.map((s) => s.status)).toEqual(['waiting', 'not-reached'])
        expect(countAt(result, 'villager', 60)).toBe(3)
    })

    it('waits for an entry above the current age without holding back the villager order', () => {
        const barracks = editGameData((parts) =>
            withStart(parts, (start) => {
                start.buildings.value = ['capital-town-center', 'barracks']
            }),
        )
        const result = run([{ action: 'produce', producer: 'barracks', unit: 'spearman' }], { game: barracks })
        expect(result.steps[0].status).toBe('waiting')
        expect(countAt(result, 'villager', 60)).toBe(3)
    })

    it('waits while the population would pass supply, without a reserve', () => {
        const produce = stepHandlers.produce!
        const outcomes: StepStart[] = []
        let result!: SimulationResult
        withHandler(
            'produce',
            (step, index, s) => {
                const outcome = produce(step, index, s)
                outcomes.push(outcome)
                return outcome
            },
            () => {
                result = run([{ action: 'produce', producer: 'capital-town-center', unit: 'scout', count: 1, trigger: at(45) }], { inputs: { autoHouses: false } })
            },
        )
        expect(result.steps[0].status).toBe('waiting')
        const blocked = outcomes.filter((o) => o.started === false && o.waitingOn === 'population')
        expect(blocked).not.toHaveLength(0)
        for (const outcome of blocked) {
            expect(outcome).not.toHaveProperty('reserve')
        }
    })
})

describe('handler seam', () => {
    it('leaves an action with no registered handler waiting and blocking', () => {
        const withMill = editGameData((parts) =>
            withStart(parts, (start) => {
                start.buildings.value = ['capital-town-center', 'mill']
                start.resources.value = { food: 200, wood: 200, gold: 200, stone: 0 }
            }),
        )
        const steps: BuildStep[] = [
            { action: 'research', tech: 'wheelbarrow' },
            { action: 'rally', producer: 'capital-town-center', to: 'wood' },
        ]
        withHandler('research', undefined as never, () => {
            const result = run(steps, { game: withMill })
            expect(result.steps.map((s) => s.status)).toEqual(['waiting', 'not-reached'])
            expect(result.warnings.map((w) => w.code)).toContain('step-stuck')
        })
        expect(run(steps, { game: withMill }).steps[1].status).toBe('completed')
    })

    it('starts a step through a registered handler with no loop change', () => {
        const registered = stepHandlers.build
        withHandler(
            'build',
            () => ({ started: true }),
            () => {
                const result = run([
                    { action: 'build', building: 'house', from: 'sheep', trigger: at(15) },
                    { action: 'rally', producer: 'capital-town-center', to: 'wood' },
                ])
                expect(result.steps[0]).toMatchObject({ status: 'in-progress', armedAt: 15, startedAt: 15 })
                expect(result.steps[1]).toMatchObject({ status: 'completed', startedAt: 15 })
            },
        )
        expect(registered).toBeTypeOf('function')
        expect(stepHandlers.build).toBe(registered)
    })

    it('runs a handler event through schedule in time order', () => {
        const fired: string[] = []
        withHandler(
            'research',
            (_step, _index, s) => {
                s.schedule(s.time + 7, (later) => fired.push(`a@${later.time}`))
                s.schedule(s.time + 3, (later) => fired.push(`b@${later.time}`))
                s.schedule(s.time + 3, (later) => fired.push(`c@${later.time}`))
                return { started: true }
            },
            () => {
                run([{ action: 'research', tech: 'wheelbarrow', trigger: at(1) }])
            },
        )
        expect(fired).toEqual(['b@4', 'c@4', 'a@8'])
    })
})

describe('sampling', () => {
    it('samples every SAMPLE_SECONDS and at the horizon', () => {
        const result = run([], { inputs: { durationSeconds: 62 } })
        expect(result.sampleSeconds).toBe(SAMPLE_SECONDS)
        expect(SAMPLE_SECONDS).toBe(5)
        expect(result.times.slice(0, 3)).toEqual([0, 5, 10])
        expect(result.times.slice(-2)).toEqual([60, 62])
        expect(result.times).toHaveLength(14)
        const arrays = [...Object.values(result.gatherRates), ...Object.values(result.floating), ...Object.values(result.gathered), ...result.unitsProduced.map((u) => u.counts)]
        arrays.forEach((values) => expect(values).toHaveLength(result.times.length))
        expect(run([], { inputs: { durationSeconds: 60 } }).times.slice(-2)).toEqual([55, 60])
    })

    it('applies a rally at 0 before the first sample', () => {
        const result = run([{ action: 'rally', producer: 'capital-town-center', to: 'wood', trigger: at(0) }])
        expect(result.steps[0].startedAt).toBe(0)
        expect(result.gatherRates.wood[sampleIndex(result, 25)]).toBeCloseTo(woodRate * 60, 9)
    })

    it('reports the run shape', () => {
        const result = run([])
        expect(result.civ).toBe('english')
        expect(result.durationSeconds).toBe(inputs.durationSeconds)
        expect(result.ages).toEqual([{ age: 1, reachedAt: 0 }])
        expect(result.notes).toEqual([])
    })
})

describe('civ rules', () => {
    const def = run([])

    it('defaults to the english rules, which are the empty frozen set', () => {
        expect(civRules('english')).toBe(NO_CIV_RULES)
        expect(Object.isFrozen(NO_CIV_RULES)).toBe(true)
        expect(run([], { rules: NO_CIV_RULES })).toEqual(def)
    })

    it('gatherRateModifier scales the income', () => {
        const result = run([], { rules: { gatherRateModifier: (rate, ctx) => (ctx.node === 'sheep' ? rate * 2 : rate) } })
        expect(result.gatherRates.food[0]).toBeCloseTo(6 * 2 * r * 60, 9)
    })

    it('productionModifier changes the production time', () => {
        const result = run([], { rules: { productionModifier: (seconds, ctx) => (ctx.producer === 'capital-town-center' ? seconds / 2 : seconds) } })
        expect(countAt(result, 'villager', 10)).toBe(1)
        expect(countAt(def, 'villager', 10)).toBe(0)
    })

    it('supplyProvider changes the supply a building gives', () => {
        const result = run([], { inputs: { autoHouses: false }, rules: { supplyProvider: (supply) => supply + 10 } })
        expect(countAt(result, 'villager', 80)).toBe(4)
        expect(countAt(run([], { inputs: { autoHouses: false } }), 'villager', 80)).toBe(3)
        let supply!: number
        withHandler(
            'move',
            (_step, _index, s) => {
                supply = s.supply
                return { started: true }
            },
            () => {
                run([{ action: 'move', count: 0, from: 'sheep', to: 'sheep' }], { rules: { supplyProvider: () => 500 } })
            },
        )
        expect(supply).toBe(data.base.maxPopCap.value)
    })

    it('villagerProducer decides which buildings carry the villager order', () => {
        const result = run([], { rules: { villagerProducer: (isProducer, ctx) => isProducer && ctx.baseId !== 'capital-town-center' } })
        expect(result.unitsProduced).toEqual([])
        expect(result.floating.food[0]).toBe(200)
    })

    it('dropOffRule picks the walk the gather rate uses', () => {
        const farWalk = { trips: { sheep: { walkSecondsTownCenter: 20 } } }
        const result = run([], { inputs: farWalk, rules: { dropOffRule: (has, ctx) => has || ctx.node === 'sheep' } })
        expect(result.gatherRates.food[0]).toBeCloseTo(6 * (10 / (10 / 0.75 + 2.86)) * 60, 9)
        expect(run([], { inputs: farWalk }).gatherRates.food[0]).toBeCloseTo(6 * (10 / (10 / 0.75 + 20)) * 60, 9)
    })

    it('startingState replaces the start', () => {
        const result = run([], { rules: { startingState: (start) => ({ ...start, resources: { ...start.resources, value: { food: 40, wood: 0, gold: 0, stone: 0 } } }) } })
        expect(result.floating.food[0]).toBeCloseTo(40, 9)
        expect(result.floating.wood[0]).toBe(0)
    })
})

describe('game data drives the run', () => {
    it('follows the villager production time', () => {
        const quick = editGameData((parts) => {
            const villager = (parts.snapshot.units as unknown as { id: string; costs: { time: number } }[]).find((u) => u.id === 'villager-1')
            villager!.costs.time = 10
        })
        expect(countAt(run([], { game: quick }), 'villager', 10)).toBe(1)
    })

    it('follows a productionSpeed effect', () => {
        const quick = editGameData((parts) => {
            parts.civData.effects.push({ property: 'productionSpeed', select: { id: ['villager'] }, effect: 'multiply', value: 2, type: 'passive', grantedBy: 'civ', source: 'test', unverified: true })
        })
        expect(countAt(run([], { game: quick }), 'villager', 10)).toBe(1)
    })

    it('follows the sheep gather rate', () => {
        const slow = editGameData((parts) => {
            parts.base.gatherNodes.sheep.rate.value = 0.5
        })
        expect(run([], { game: slow }).gatherRates.food[0]).toBeCloseTo(6 * (10 / (10 / 0.5 + 2.86)) * 60, 9)
    })
})

describe('invalid engine input', () => {
    type VillagerCosts = { food: number; gold: number; popcap: number; time: number }
    const withVillagerCosts = (costs: Partial<VillagerCosts>, edit: (parts: Parts) => void = () => {}) =>
        editGameData((parts) => {
            const villager = (parts.snapshot.units as unknown as { id: string; costs: VillagerCosts }[]).find((u) => u.id === 'villager-1')
            Object.assign(villager!.costs, costs)
            edit(parts)
        })
    const zeroSpeed = editGameData((parts) => {
        parts.civData.effects.push({ property: 'productionSpeed', select: { id: ['villager'] }, effect: 'multiply', value: 0, type: 'passive', grantedBy: 'civ', source: 'test', unverified: true })
    })
    const timeMessage = (got: string) => `production time for "villager" at "capital-town-center" must be a positive finite number, got ${got}`

    it.each([
        ['time 0, auto houses', { game: withVillagerCosts({ time: 0 }), inputs: { autoHouses: true } }, '0'],
        ['time 0, no auto houses', { game: withVillagerCosts({ time: 0 }), inputs: { autoHouses: false } }, '0'],
        ['free instant villager, auto houses', { game: withVillagerCosts({ time: 0, food: 0, gold: 0, popcap: 0 }), inputs: { autoHouses: true } }, '0'],
        ['free instant villager, no auto houses', { game: withVillagerCosts({ time: 0, food: 0, gold: 0, popcap: 0 }), inputs: { autoHouses: false } }, '0'],
        ['productionModifier 0', { rules: { productionModifier: () => 0 } }, '0'],
        ['productionModifier -5', { rules: { productionModifier: () => -5 } }, '-5'],
        ['productionModifier NaN', { rules: { productionModifier: () => NaN } }, 'NaN'],
        ['productionSpeed multiply 0', { game: zeroSpeed }, 'Infinity'],
    ])('rejects a unit production time that is not a positive finite number: %s', (_, options, got) => {
        expect(() => run([], options)).toThrow(new Error(timeMessage(got)))
    })

    it('checks the production time of an ordered villager that is never paid while auto houses plan supply', () => {
        const game = withVillagerCosts({ time: 0 }, (parts) =>
            withStart(parts, (start) => {
                start.resources.value.food = 0
            }),
        )
        const start: BuildStart = { rally: 'sheep', villagers: {} }
        expect(() => run([], { game, start, inputs: { autoHouses: true } })).toThrow(new Error(timeMessage('0')))
        expect(run([], { game, start, inputs: { autoHouses: false } }).unitsProduced).toEqual([])
    })

    it.each([
        ['the town center with no start rally', {}, 'capital-town-center'],
        [
            'a villagerProducer hook with no start rally',
            {
                game: editGameData((parts) =>
                    withStart(parts, (start) => {
                        start.buildings.value = ['capital-town-center', 'mill']
                    }),
                ),
                rules: { villagerProducer: (_: boolean, ctx: { baseId: string }) => ctx.baseId === 'mill' },
            },
            'mill',
        ],
    ])('rejects a villager spawn with no rally: %s', (_, options, building) => {
        expect(() => run([], { ...options, start: {} as BuildStart })).toThrow(new Error(`building "${building}" instance 1 spawned a villager but has no rally`))
    })
})

describe('villagerTarget', () => {
    const target = (value: number, from?: GameData) => editGameData((parts) => void (parts.base.villagerTarget.value = value), from)
    const twoTowns = editGameData((parts) => withStart(parts, (start) => void (start.buildings.value = ['capital-town-center', 'town-center'])))
    const options = { inputs: { autoHouses: false, nodeAmounts: INFINITE_NODES, durationSeconds: 600 }, rules: { supplyProvider: () => 200 } }
    const start = Object.values(data.civData.startingState.villagers.value).reduce((sum, n) => sum + n, 0)

    it('stops the default villager order once villagerTarget villagers exist', () => {
        const result = run([], { game: target(start + 3), ...options })
        expect([20, 40, 60, 80, 600].map((t) => countAt(result, 'villager', t))).toEqual([1, 2, 3, 3, 3])
    })

    it('counts villagers in production, so two producers stop at the target together', () => {
        const result = run([], { game: target(start + 3, twoTowns), ...options })
        expect(countAt(result, 'villager', 600)).toBe(3)
    })

    it('resumes villagers on a producer whose counted order ran out', () => {
        const result = run([{ action: 'produce', producer: 'capital-town-center', unit: 'scout', count: 1, trigger: at(30) }], options)
        // The scout replaces the villager order at 30; once it spawns, the Town Center goes back to villagers.
        expect(countAt(result, 'scout', 600)).toBe(1)
        expect(countAt(result, 'villager', 600)).toBeGreaterThan(countAt(result, 'villager', 60) + 20)
    })

    it('does not cap the villagers of a produce step', () => {
        const result = run([{ action: 'produce', producer: 'capital-town-center', unit: 'villager', count: 3 }], { game: target(0), ...options })
        expect(countAt(result, 'villager', 600)).toBe(3)
    })
})

describe('performance', () => {
    it('runs an hour with twenty steps in well under a second', () => {
        const steps: BuildStep[] = []
        for (let i = 0; i < 5; i += 1) {
            steps.push(
                { action: 'rally', producer: 'capital-town-center', to: i % 2 ? 'wood' : 'sheep', trigger: at(i * 60) },
                { action: 'produce', producer: 'capital-town-center', unit: 'villager', count: 1 },
                { action: 'pause', producer: 'capital-town-center' },
                { action: 'produce', producer: 'capital-town-center', unit: 'villager' },
            )
        }
        const started = performance.now()
        const result = run(steps, { game: noAutoVillagers(), inputs: { durationSeconds: 3600, nodeAmounts: INFINITE_NODES }, rules: { supplyProvider: () => 200 } })
        expect(performance.now() - started).toBeLessThan(1000)
        expect(result.steps.every((s) => s.status !== 'waiting')).toBe(true)
        expect(countAt(result, 'villager', 3600)).toBe(3600 / 20)
    })

    it('runs an hour of continuous production past the population cap in under two seconds', () => {
        const steps: BuildStep[] = [
            { action: 'produce', producer: 'capital-town-center', unit: 'villager' },
            { trigger: at(240), action: 'rally', producer: 'capital-town-center', to: 'wood' },
            { trigger: at(480), action: 'rally', producer: 'capital-town-center', to: 'gold' },
            { trigger: at(600), action: 'rally', producer: 'capital-town-center', to: 'sheep' },
            { action: 'build', building: 'barracks', from: 'wood', repeat: 10 },
            { trigger: at(900), action: 'produce', producer: 'barracks', unit: 'man-at-arms' },
        ]
        const started = performance.now()
        const result = run(steps, { inputs: { durationSeconds: SIM_INPUT_BOUNDS.durationSeconds.max, nodeAmounts: INFINITE_NODES } })
        const elapsed = performance.now() - started
        expect(result.spawnedPopulation[result.spawnedPopulation.length - 1]).toBeGreaterThan(data.base.maxPopCap.value)
        expect(elapsed).toBeLessThan(2000)
    })
})

const COMMENTS_STRINGS_AND_REGEXES = /\/\*[\s\S]*?\*\/|\/\/.*$|'(?:\\.|[^'\\\n])*'|"(?:\\.|[^"\\\n])*"|`(?:\\.|[^`\\])*`|\/\^.*?\$\//gm

function numericLiteralsIn(code: string): string[] {
    const bare = code.replace(COMMENTS_STRINGS_AND_REGEXES, (token) => (token.startsWith('/*') || token.startsWith('//') ? ' ' : "''"))
    return [...bare.matchAll(/(?<![\w.])\d[\d.]*(?:e-?\d+)?/g)].map((m) => m[0])
}

describe('numericLiteralsIn', () => {
    it.each([
        ['an apostrophe in a doc comment', "/** doesn't count 42 */\nconst a = 7", ['7']],
        ['a backtick in a doc comment', '/** the `x` value 42 */\nconst a = 8', ['8']],
        ['digits in a block comment', '/* 42 */ const a = 9', ['9']],
        ['digits in a line comment with a quote', "// it's 42\nconst a = 3", ['3']],
        ['a // inside a string', "const a = 'http://x'; const b = 4", ['4']],
        ['a /* inside a string', 'const a = "/* 42"; const b = 6', ['6']],
        ['digits inside strings', "const a = 'x 42' + `y 43` + \"z 44\"", []],
    ])('reads %s as comment or string text only', (_name, code, expected) => {
        expect(numericLiteralsIn(code)).toEqual(expected)
    })
})

describe('source shape', () => {
    const source = (file: string) => readFileSync(join(__dirname, file), 'utf8')

    it('exports exactly the seam names', () => {
        const names = (file: string) => [...source(file).matchAll(/^export (?:const|function|interface|type) (\w+)/gm)].map((m) => m[1]).sort()
        expect(names('simulate.ts')).toEqual(
            ['BuildingInstance', 'EngineState', 'PaidItem', 'ProductionOrder', 'RallySource', 'SAMPLE_SECONDS', 'StepHandler', 'StepStart', 'accrueWait', 'addBuildingInstance', 'assignGatherers', 'hasPopulationRoom', 'simulateBuildOrder', 'stepHandlers', 'triggerHolds', 'triggerWakeAt'].sort(),
        )
        expect(names('civ-rules.ts')).toEqual(['CivRuleContext', 'CivRules', 'NO_CIV_RULES', 'civRules'].sort())
        expect(source('simulate.ts').match(/^export /gm)).toHaveLength(16)
        expect(source('civ-rules.ts').match(/^export /gm)).toHaveLength(4)
    })

    it('has no numeric literal beyond 0, 1, 60, the sample step and the one shared tolerance', () => {
        const literalsOf = (file: string) => numericLiteralsIn(source(file))
        for (const file of ['simulate.ts', 'civ-rules.ts']) {
            const literals = literalsOf(file)
            expect(literals.filter((n) => !['0', '1', '60', '5'].includes(n)), file).toEqual([])
            expect(literals.filter((n) => n === '5'), file).toHaveLength(file === 'simulate.ts' ? 1 : 0)
        }
        expect(literalsOf('engine-common.ts').filter((n) => n !== '0' && n !== '1')).toEqual(['1e-9'])
    })
})

describe('depletions and warnings', () => {
    it('are empty while every node is infinite', () => {
        const prebuilt = simulateBuildOrder(listBuilds()[0], data, inputsFor(data, { durationSeconds: 3600, nodeAmounts: INFINITE_NODES }))
        const oneStep = run([{ action: 'produce', producer: 'capital-town-center', unit: 'villager', count: 1 }], { inputs: { nodeAmounts: INFINITE_NODES } })
        const infinite = FINITE_GATHER_NODES.map((node) => ({ node, amount: null, depletedAt: null }))
        const goldAt = infinite.findIndex((d) => d.node === 'gold') + 1
        const withReactionDeposit = [...infinite.slice(0, goldAt), { node: 'gold#2', amount: 4000, depletedAt: null }, ...infinite.slice(goldAt)]
        expect(prebuilt.depletions).toEqual(withReactionDeposit)
        expect(oneStep.depletions).toEqual(infinite)
        for (const result of [prebuilt, oneStep]) {
            expect(result.warnings).toEqual([])
        }
    })
})

describe('why steps wait', () => {
    const noHouses = { autoHouses: false }
    const barracks = editGameData((parts) =>
        withStart(parts, (start) => {
            start.buildings.value = ['capital-town-center', 'barracks']
            start.resources.value = { food: 0, wood: 200, gold: 100, stone: 0 }
        }),
    )
    const sum = (timing: StepTiming) => Object.values(timing.waitBreakdown).reduce((total, seconds) => total + seconds, 0)
    const horizon = inputs.durationSeconds

    it('reports resources and splits nothing else for a step short of food', () => {
        const result = run([{ action: 'produce', producer: 'barracks', unit: 'man-at-arms', count: 1 }], { game: barracks })
        const [step] = result.steps
        expect(Object.keys(step.waitBreakdown)).toEqual(['resources'])
        expect(step.waitBreakdown.resources).toBeCloseTo(step.waitSeconds, 9)
        expect(step.waitSeconds).toBeGreaterThan(0)
        expect(step.waitingOn).toBeNull()
    })

    it('reports prerequisite for a missing instance and earlier-step behind it, never for a reaction', () => {
        const result = run([
            { action: 'produce', producer: 'capital-town-center', instance: 2, unit: 'villager' },
            { action: 'rally', producer: 'capital-town-center', to: 'wood' },
            { action: 'rally', producer: 'capital-town-center', to: 'sheep', trigger: { kind: 'depleted', node: 'stone' }, reaction: true },
        ])
        expect(result.steps.map((s) => s.waitingOn)).toEqual(['prerequisite', 'earlier-step', 'trigger'])
        expect(result.steps[0].waitBreakdown.prerequisite).toBeCloseTo(horizon, 9)
        expect(result.steps[1].waitBreakdown).toEqual({})
        expect(result.steps[2]).toMatchObject({ status: 'not-reached', waitBreakdown: {} })
    })

    it('reports trigger for the first unstarted non-reaction step and for unarmed reactions around it', () => {
        const unarmed: BuildStep = { action: 'rally', producer: 'capital-town-center', to: 'sheep', trigger: { kind: 'depleted', node: 'stone' }, reaction: true }
        const result = run([unarmed, { action: 'rally', producer: 'capital-town-center', to: 'wood', trigger: at(horizon + 1) }, unarmed])
        for (const step of result.steps) {
            expect(step).toMatchObject({ status: 'not-reached', waitingOn: 'trigger', waitBreakdown: {} })
        }
    })

    it('reports population when supply is full', () => {
        const result = run([{ action: 'produce', producer: 'capital-town-center', unit: 'scout', count: 1, trigger: at(45) }], { inputs: noHouses })
        expect(result.steps[0].waitingOn).toBe('population')
        expect(result.steps[0].waitBreakdown.population).toBeCloseTo(horizon - 45, 9)
    })

    it('reports prerequisite for an unregistered action', () => {
        const handlers = stepHandlers as Record<string, unknown>
        const saved = handlers.rally
        delete handlers.rally
        try {
            const result = run([{ action: 'rally', producer: 'capital-town-center', to: 'wood' }])
            expect(result.steps[0]).toMatchObject({ status: 'waiting', waitingOn: 'prerequisite' })
        } finally {
            handlers.rally = saved
        }
    })

    it('reports villagers for a build and a numeric move short of villagers, never for move all', () => {
        const start: BuildStart = { villagers: { sheep: 6 }, rally: 'sheep' }
        const built = run([{ action: 'build', building: 'house', builders: 7, from: 'sheep' }], { start, inputs: { ...noHouses, nodeAmounts: {} } })
        expect(built.steps[0].waitBreakdown.villagers).toBeGreaterThan(0)
        expect(built.steps[0].waitBreakdown.villagers).toBeCloseTo(built.steps[0].waitSeconds, 9)
        const moved = run([{ action: 'move', count: 50, from: 'sheep', to: 'wood' }], { start })
        expect(moved.steps[0]).toMatchObject({ status: 'waiting', waitingOn: 'villagers' })
        const all = run([{ action: 'move', count: 'all', from: 'berry', to: 'wood' }], { start })
        expect(all.steps[0]).toMatchObject({ status: 'completed', startedAt: 0, waitingOn: null, waitBreakdown: {} })
    })

    it('splits one wait between villagers and resources', () => {
        const poor = editGameData((parts) =>
            withStart(parts, (start) => {
                start.resources.value = { food: 0, wood: 100, gold: 0, stone: 0 }
            }),
        )
        const result = run([{ action: 'build', building: 'barracks', builders: 7, from: 'sheep' }], {
            game: poor,
            start: { villagers: { sheep: 6, wood: 1 }, rally: 'sheep' },
            inputs: noHouses,
        })
        const [step] = result.steps
        expect(step.status).not.toBe('waiting')
        expect(step.waitBreakdown.villagers).toBeGreaterThan(0)
        expect(step.waitBreakdown.resources).toBeGreaterThan(0)
        expect(sum(step)).toBeCloseTo(step.startedAt! - step.armedAt!, 9)
    })

    it('keeps breakdowns summing to the wait, with no zero keys', () => {
        const result = run(
            [
                { action: 'produce', producer: 'barracks', unit: 'man-at-arms', count: 1 },
                { action: 'research', tech: 'textiles' },
                { action: 'rally', producer: 'capital-town-center', to: 'wood' },
            ],
            { game: barracks },
        )
        const [started, stuck, behind] = result.steps
        expect(sum(started)).toBeCloseTo(started.waitSeconds, 9)
        expect(sum(stuck)).toBeCloseTo(horizon - stuck.armedAt!, 9)
        expect(behind.waitBreakdown).toEqual({})
        for (const step of result.steps) {
            Object.values(step.waitBreakdown).forEach((seconds) => expect(seconds).toBeGreaterThan(0))
        }
    })

    it('warns once per waiting step at the horizon, reactions included, after node warnings at the same instant', () => {
        const stuckOrder: BuildStep[] = [
            { action: 'produce', producer: 'capital-town-center', instance: 2, unit: 'villager' },
            { action: 'rally', producer: 'capital-town-center', to: 'wood' },
            { action: 'move', count: 6, from: 'berry', to: 'farm', trigger: { kind: 'depleted', node: 'berry' }, reaction: true },
        ]
        const result = run(stuckOrder, { start: { villagers: { berry: 3, wood: 3 }, rally: 'wood' }, inputs: { nodeAmounts: { berry: 0 } } })
        expect(result.warnings.map((w) => w.code)).toEqual(['node-depleted', 'step-stuck', 'step-stuck'])
        expect(result.warnings[1]).toEqual({
            code: 'step-stuck',
            severity: 'warning',
            message: 'step 1 (produce) was still waiting on prerequisite at 20:00, from 0:00.',
            step: 0,
            waitingOn: 'prerequisite',
            at: 0,
        })
        expect(result.warnings[2]).toMatchObject({ step: 2, waitingOn: 'villagers', at: 0 })
        expect(result.steps[2]).toMatchObject({ status: 'waiting', waitingOn: 'villagers', armedAt: 0 })
        expect(sum(result.steps[2])).toBeCloseTo(horizon, 9)
        expect(run(stuckOrder).warnings).toEqual(run(stuckOrder).warnings)
        expect(run(stuckOrder).steps.map((s) => s.waitBreakdown)).toEqual(run(stuckOrder).steps.map((s) => s.waitBreakdown))
    })

    it('has no step-stuck when every step started', () => {
        expect(run([{ action: 'rally', producer: 'capital-town-center', to: 'wood' }], { inputs: { nodeAmounts: INFINITE_NODES } }).warnings).toEqual([])
    })

    it('charges only the steps whose reason is a breakdown reason', () => {
        const timing = (waitingOn: StepTiming['waitingOn']) => ({ waitingOn, waitBreakdown: {}, waitingFor: null, waitDetails: [] as StepTiming['waitDetails'] }) as StepTiming
        const steps = [timing('villagers'), timing('trigger'), timing('resources'), timing('earlier-step'), timing(null)]
        accrueWait({ steps }, [0, 1, 2, 3, 4], 2.5)
        accrueWait({ steps }, [0, 2], 1)
        expect(steps.map((s) => s.waitBreakdown)).toEqual([{ villagers: 3.5 }, {}, { resources: 3.5 }, {}, {}])
    })
})
