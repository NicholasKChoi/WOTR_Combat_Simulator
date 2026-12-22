import { describe, expect, it } from 'vitest'
import { ABBASID_RULES } from './abbasid-rules'
import { listBuilds } from './builds'
import { NO_CIV_RULES } from './civ-rules'
import type { CivRules } from './civ-rules'
import type { RefStock } from './depletion'
import { classifyTech } from './effects'
import type { BuildStart, BuildStep, SimInputs } from './model'
import { simulateBuildOrder } from './simulate'
import type { EngineState } from './simulate'
import { ABBASID, ENGLISH, editGameData, inputsFor, run } from './test-helpers'

const orchardFood = ABBASID.civData.orchardFood!.value
const onBerryAndWood: BuildStart = { villagers: { berry: 3, wood: 3 }, rally: 'wood' }
const mill: BuildStep = { action: 'build', building: 'mill', builders: 1, from: 'wood', then: 'wood' }

interface MillStock {
    instance: number
    before: RefStock | undefined
    after: RefStock | undefined
}

// The Abbasid rules with the berry stock recorded around each mill completion.
function recordingMills(seen: MillStock[]): CivRules {
    return {
        ...ABBASID_RULES,
        onBuildingComplete(state, ctx) {
            const berry = () => (state.stock.has('berry') ? { ...state.stock.get('berry')! } : undefined)
            const before = berry()
            ABBASID_RULES.onBuildingComplete!(state, ctx)
            if (ctx.baseId === 'mill') {
                seen.push({ instance: ctx.instance, before, after: berry() })
            }
        },
    }
}

function runMills(count: number, nodeAmounts: unknown, rules: CivRules = ABBASID_RULES) {
    const steps = Array<BuildStep>(count).fill(mill)
    return run(steps, { game: ABBASID, start: onBerryAndWood, inputs: { autoHouses: false, durationSeconds: 300, nodeAmounts }, rules })
}

describe('the orchard', () => {
    it('adds orchardFood to the berry amount and remaining at the first mill and nothing at the second', () => {
        expect(orchardFood).toBeGreaterThan(0)
        const seen: MillStock[] = []
        runMills(2, {}, recordingMills(seen))
        const [first, second] = seen
        expect(seen.map((s) => s.instance)).toEqual([1, 2])
        expect(first.before!.remaining).toBeGreaterThan(0)
        expect([first.after!.amount, first.after!.remaining]).toEqual([first.before!.amount! + orchardFood, first.before!.remaining! + orchardFood])
        expect(second.after).toEqual(second.before)
    })

    it('leaves an unlimited berry stock unlimited', () => {
        const seen: MillStock[] = []
        runMills(1, { berry: null }, recordingMills(seen))
        expect(seen).toEqual([{ instance: 1, before: expect.objectContaining({ amount: null, remaining: null }), after: seen[0].before }])
    })

    it('adds nothing to a berry stock that ran out before the first mill, and the run-out record and warnings stay as they were', () => {
        const seen: MillStock[] = []
        const result = runMills(1, { berry: 10 }, recordingMills(seen))
        const unmodified = runMills(1, { berry: 10 }, NO_CIV_RULES)
        const berry = result.depletions.find((d) => d.node === 'berry')!
        expect(berry.depletedAt).toBeLessThan(result.steps[0].completedAt!)
        expect(seen[0].after).toEqual(seen[0].before)
        expect([result.depletions, result.warnings]).toEqual([unmodified.depletions, unmodified.warnings])
    })

    it('completes the first mill of a run with no berry stock entry and adds none', () => {
        const state = { stock: new Map() } as unknown as EngineState
        expect(() => ABBASID_RULES.onBuildingComplete!(state, { data: ABBASID, inputs: {} as SimInputs, time: 0, baseId: 'mill', instance: 1 })).not.toThrow()
        expect(state.stock.size).toBe(0)
    })
})

describe('ABBASID_RULES on English data', () => {
    it('gives every shipped English build the result of the empty rule set', () => {
        const builds = listBuilds().filter((b) => b.civ === 'english')
        expect(builds.length).toBeGreaterThan(0)
        for (const build of builds) {
            expect(build.steps.some((s) => s.action === 'build' && s.building === 'mill'), build.name).toBe(true)
            const inputs = inputsFor(ENGLISH)
            expect(simulateBuildOrder(build, ENGLISH, inputs, ABBASID_RULES), build.name).toEqual(simulateBuildOrder(build, ENGLISH, inputs, NO_CIV_RULES))
        }
    })
})

describe('classifyTech with a Golden Age', () => {
    const adminWing = ABBASID.byId.get('administration-wing-1')!
    const withoutGoldenAge = editGameData((parts) => void delete parts.civData.goldenAge, ABBASID)

    it('supports the boostedBy tech only while the civ data has a Golden Age', () => {
        expect(adminWing.effects).toEqual([])
        expect(classifyTech(adminWing, ABBASID)).toEqual({ kind: 'supported' })
        expect(classifyTech(withoutGoldenAge.byId.get('administration-wing-1')!, withoutGoldenAge)).toEqual({ kind: 'effects-unmodeled' })
    })

    it('leaves another tech with no effects unmodeled', () => {
        const other = [...ABBASID.byId.values()].find((e) => e.type === 'technology' && e.baseId !== 'administration-wing' && (e.effects ?? []).length === 0)!
        expect(classifyTech(other, ABBASID)).toEqual({ kind: 'effects-unmodeled' })
    })
})
