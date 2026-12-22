import { describe, expect, it } from 'vitest'
import { advanceAge } from './age-up'
import type { CivRules } from './civ-rules'
import type { BuildStart, BuildStep, ChartMarker, SimulationResult } from './model'
import { buildOrderCatalog, checkBuildOrder } from './schema'
import type { EngineState } from './simulate'
import { ABBASID, INFINITE_NODES, editGameData, run } from './test-helpers'
import type { Parts } from './test-helpers'

const plenty = { food: 20000, wood: 5000, gold: 10000, stone: 0 }
const sixSheep: BuildStart = { villagers: { sheep: 6 }, rally: 'sheep' }
const inputs = { autoHouses: false, nodeAmounts: INFINITE_NODES, durationSeconds: 900 }

// Abbasid data starting at an age with a House of Wisdom, houses and plenty of every resource but stone.
function abbasidAt(age: number, edit: (parts: Parts) => void = () => {}) {
    return editGameData((parts) => {
        const start = parts.civData.startingState
        start.age.value = age
        start.buildings.value = ['capital-town-center', 'house-of-wisdom', 'house', 'house']
        start.resources.value = plenty
        edit(parts)
    }, ABBASID)
}

const research = (tech: string): BuildStep => ({ action: 'research', tech })
const archeryRange: BuildStep = { action: 'build', building: 'archery-range', builders: 1, from: 'sheep' }

function simulate(age: number, steps: BuildStep[], options: { rules?: CivRules; edit?: (parts: Parts) => void } = {}): SimulationResult {
    return run(steps, { game: abbasidAt(age, options.edit), start: sixSheep, inputs, rules: options.rules })
}

const ageUps = (result: SimulationResult) => result.markers.filter((m) => m.kind === 'age-up')

describe('advanceAge', () => {
    function stateAt(age: number, seen: number[]): EngineState {
        const rules: CivRules = { onAgeAdvance: (state, ctx) => void seen.push(ctx.age, state.age, ctx.time) }
        return { age, time: 42, ages: [], markers: [], rules } as unknown as EngineState
    }

    it('raises the age, records it and its marker at the current time, then runs onAgeAdvance with the new age', () => {
        const seen: number[] = []
        const state = stateAt(2, seen)
        advanceAge(state, { data: ABBASID, inputs: {} as never, time: 42 })
        expect(state.age).toBe(3)
        expect(state.ages).toEqual([{ age: 3, reachedAt: 42 }])
        expect(state.markers).toEqual<ChartMarker[]>([{ kind: 'age-up', label: 'Castle', at: 42 }])
        expect(seen).toEqual([3, 3, 42])
    })

    it('throws at the last age and records no age or marker', () => {
        const seen: number[] = []
        const state = stateAt(4, seen)
        expect(() => advanceAge(state, { data: ABBASID, inputs: {} as never, time: 42 })).toThrow('age 4 is already the last age')
        expect([state.age, state.ages, state.markers, seen]).toEqual([4, [], [], []])
    })
})

describe('a wing research', () => {
    it('advances the Dark Age at its completion instant, and a step that needs the Feudal Age starts then and not earlier', () => {
        const result = simulate(1, [research('economic-wing'), archeryRange])
        const done = result.steps[0].completedAt!
        expect(result.steps[0]).toMatchObject({ startedAt: 0, status: 'completed' })
        expect(done).toBe(100)
        expect(result.ages).toEqual([
            { age: 1, reachedAt: 0 },
            { age: 2, reachedAt: done },
        ])
        expect(ageUps(result)).toEqual([{ kind: 'age-up', label: 'Feudal', at: done }])
        expect(result.steps[1]).toMatchObject({ armedAt: 0, startedAt: done })
    })

    it('records the research before the age advance and completes its step after onAgeAdvance', () => {
        const seen: unknown[] = []
        const rules: CivRules = {
            onAgeAdvance(state) {
                seen.push(state.researchedIds.has('economic-wing-1'), state.researched.has('economic-wing'), state.markers.some((m) => m.label === 'economic-wing'), state.steps[0].completedAt)
            },
        }
        const result = simulate(1, [research('economic-wing')], { rules })
        expect(seen).toEqual([true, true, true, null])
        expect(result.steps[0]).toMatchObject({ status: 'completed', completedAt: 100 })
    })

    it('in the Feudal Age is paid at the Feudal tier and advances to the Castle Age', () => {
        const result = simulate(2, [research('culture-wing')])
        expect(result.spent.research.at(-1)).toBe(1800)
        expect(result.ages).toEqual([
            { age: 2, reachedAt: 0 },
            { age: 3, reachedAt: 100 },
        ])
        expect(ageUps(result)).toEqual([{ kind: 'age-up', label: 'Castle', at: 100 }])
    })

    it('in the last age is paid at tier 4, completes with its marker and advances no age', () => {
        const result = simulate(4, [research('military-wing')])
        expect(result.spent.research.at(-1)).toBe(3600)
        expect(result.steps[0]).toMatchObject({ status: 'completed', completedAt: 100 })
        expect(result.markers).toContainEqual(expect.objectContaining({ label: 'military-wing', at: 100 }))
        expect(result.ages).toEqual([{ age: 4, reachedAt: 0 }])
    })

    it('whose picked tier is below the age at completion advances no age', () => {
        const withoutEconomicWing2 = (parts: Parts) => {
            parts.snapshot.technologies = parts.snapshot.technologies.filter((t) => t.id !== 'economic-wing-2')
        }
        const result = simulate(1, [research('culture-wing'), research('economic-wing')], { edit: withoutEconomicWing2 })
        expect(result.steps.map((s) => [s.startedAt, s.completedAt])).toEqual([
            [0, 100],
            [100, 200],
        ])
        expect(result.spent.research.at(-1)).toBe(600 + 600)
        expect(result.markers).toContainEqual(expect.objectContaining({ label: 'economic-wing', at: 200 }))
        expect(result.ages).toEqual([
            { age: 1, reachedAt: 0 },
            { age: 2, reachedAt: 100 },
        ])
    })

    it('then a second wing waits for the one House of Wisdom, is paid at the new age tier and advances the next age', () => {
        const result = simulate(1, [research('economic-wing'), research('culture-wing')])
        expect(result.steps.map((s) => [s.startedAt, s.completedAt])).toEqual([
            [0, 100],
            [100, 200],
        ])
        expect(result.spent.research.at(-1)).toBe(600 + 1800)
        expect(result.ages).toEqual([
            { age: 1, reachedAt: 0 },
            { age: 2, reachedAt: 100 },
            { age: 3, reachedAt: 200 },
        ])
    })

    it('of the same wing twice is the already-researched issue on the second step only', () => {
        const order = { civ: 'abbasid', name: 'twice', start: sixSheep, steps: [research('economic-wing'), research('economic-wing')] }
        const result = checkBuildOrder(order, buildOrderCatalog(ABBASID))
        expect(result.ok ? [] : result.issues.map((i) => [i.code, i.step])).toEqual([['invalid', 1]])
    })

    it.each([
        ['economic-wing', { code: 'tech-effect-ignored', properties: ['hitpoints'] }],
        ['military-wing', { code: 'tech-effect-ignored', properties: ['hitpoints'] }],
        ['culture-wing', { code: 'tech-effect-ignored', properties: ['hitpoints'] }],
    ])('of %s yields one debug note', (tech, note) => {
        expect(simulate(1, [research(tech)]).notes).toEqual([expect.objectContaining({ ...note, step: 0, tech, severity: 'debug' })])
    })

    it('of administration-wing yields no note, since the Golden Age models it', () => {
        expect(simulate(1, [research('administration-wing')]).notes).toEqual([])
    })
})
