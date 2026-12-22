import { describe, expect, it } from 'vitest'
import { listBuilds } from './builds'
import type { CivRules } from './civ-rules'
import type { BuildStep, SimulationResult, SimWarning } from './model'
import { simulateBuildOrder } from './simulate'
import { ENGLISH, at, dataForCiv, inputsFor, noAutoVillagers, noneNegative, run, startingWith } from './test-helpers'

// Nobody gathers gold at the start, so a move off gold waits on villagers until someone is sent there.
const offGold = (fields: Partial<Extract<BuildStep, { action: 'move' }>> = {}): BuildStep => ({ action: 'move', count: 1, from: 'gold', to: 'wood', ...fields })
const sheepToGold = (walkSeconds: number): BuildStep => ({ action: 'move', count: 1, from: 'sheep', to: 'gold', walkSeconds })
const rallyTo = (to: 'wood' | 'gold', fields: Partial<BuildStep> = {}): BuildStep => ({ action: 'rally', producer: 'capital-town-center', to, ...fields }) as BuildStep

const warningsOf = <C extends SimWarning['code']>(result: SimulationResult, code: C) => result.warnings.filter((w): w is Extract<SimWarning, { code: C }> => w.code === code)

describe('the skip instant', () => {
    it('skips a move off a node with too few villagers at exactly armedAt + N and starts the next step in that instant', () => {
        const result = run([offGold({ trigger: at(20), skipAfterSeconds: 13 }), rallyTo('wood')], { inputs: { durationSeconds: 120 } })
        expect(result.steps[0]).toMatchObject({ status: 'skipped', armedAt: 20, startedAt: null, skippedAt: 33, waitingOn: 'villagers' })
        expect(result.steps[1]).toMatchObject({ status: 'completed', armedAt: 33, startedAt: 33 })
    })

    it('lets a step that an event due at the skip instant makes startable start rather than skip', () => {
        const result = run([sheepToGold(10), offGold({ skipAfterSeconds: 10 })], { inputs: { durationSeconds: 120 } })
        expect(result.steps[0].completedAt).toBe(10)
        expect(result.steps[1]).toMatchObject({ armedAt: 0, startedAt: 10, skippedAt: null })
    })

    it('lets a reaction start through a zero-second walk that arrives within the skip instant', () => {
        const steps = (skipAfterSeconds?: number): BuildStep[] => [
            { ...offGold({ skipAfterSeconds }), trigger: { kind: 'depleted', node: 'sheep' }, reaction: true },
            { action: 'move', count: 1, from: 'sheep', to: 'stone', walkSeconds: 10 },
            { action: 'move', count: 1, from: 'stone', to: 'gold', walkSeconds: 0 },
        ]
        const inputs = { durationSeconds: 120, nodeAmounts: { sheep: 0 } }
        expect(run(steps(), { inputs }).steps[0]).toMatchObject({ armedAt: 0, startedAt: 10 })
        expect(run(steps(10), { inputs }).steps[0]).toMatchObject({ status: 'completed', startedAt: 10, skippedAt: null })
    })

    it('decides a reaction skip after a cursor skip in the same instant, whose next step walks zero seconds to free the reaction', () => {
        const steps = (skipAfterSeconds: number): BuildStep[] => [
            { ...offGold({ skipAfterSeconds }), trigger: { kind: 'depleted', node: 'sheep' }, reaction: true },
            { action: 'move', count: 1, from: 'stone', to: 'wood', skipAfterSeconds: 10 },
            sheepToGold(0),
        ]
        const inputs = { durationSeconds: 120, nodeAmounts: { sheep: 0 } }
        const later = run(steps(11), { inputs })
        expect(later.steps[0].startedAt).toBe(10)
        expect(later.steps[1]).toMatchObject({ status: 'skipped', skippedAt: 10 })
        expect(run(steps(10), { inputs }).steps[0]).toMatchObject({ status: 'completed', startedAt: 10, skippedAt: null })
    })

    it('skips a reaction due in the same instant as a cursor skip at that instant', () => {
        const reaction = { ...offGold({ skipAfterSeconds: 10 }), trigger: { kind: 'depleted', node: 'sheep' }, reaction: true } as BuildStep
        const result = run([reaction, offGold({ skipAfterSeconds: 10 }), rallyTo('wood')], { inputs: { durationSeconds: 120, nodeAmounts: { sheep: 0 } } })
        expect(result.steps.map((s) => [s.status, s.armedAt, s.skippedAt])).toEqual([
            ['skipped', 0, 10],
            ['skipped', 0, 10],
            ['completed', 10, null],
        ])
    })

    it.each<[string, number | undefined]>([
        ['a larger N', 1000],
        ['no N', undefined],
    ])('skips one step while the next, with %s, keeps waiting to the end with a step-stuck warning', (_, skipAfterSeconds) => {
        const result = run([offGold({ skipAfterSeconds: 10 }), offGold({ skipAfterSeconds })], { inputs: { durationSeconds: 120 } })
        expect(result.steps.map((s) => [s.status, s.armedAt, s.skippedAt])).toEqual([
            ['skipped', 0, 10],
            ['waiting', 10, null],
        ])
        expect(warningsOf(result, 'step-stuck').map((w) => w.step)).toEqual([1])
        expect(warningsOf(result, 'step-skipped').map((w) => w.step)).toEqual([0])
    })

    it('leaves a step waiting when the run ends before armedAt + N', () => {
        const result = run([offGold({ trigger: at(30), skipAfterSeconds: 91 })], { inputs: { durationSeconds: 120 } })
        expect(result.steps[0]).toMatchObject({ status: 'waiting', armedAt: 30, skippedAt: null })
        expect(warningsOf(result, 'step-stuck')).toHaveLength(1)
        expect(warningsOf(result, 'step-skipped')).toEqual([])
    })
})

describe('copies, triggers and started steps', () => {
    it('times each copy from its own armedAt, so one copy is skipped while the next starts', () => {
        const result = run([sheepToGold(15), offGold({ repeat: 3, skipAfterSeconds: 10 })], { inputs: { durationSeconds: 120 } })
        expect(result.steps[0].completedAt).toBe(15)
        expect(result.steps.slice(1).map((s) => [s.copy, s.status, s.armedAt, s.startedAt, s.skippedAt])).toEqual([
            [1, 'skipped', 0, null, 10],
            [2, 'completed', 10, 15, null],
            [3, 'skipped', 15, null, 25],
        ])
    })

    it('never arms or skips a step whose trigger never holds', () => {
        const result = run([offGold({ trigger: at(3000), skipAfterSeconds: 1 })], { inputs: { durationSeconds: 120 } })
        expect(result.steps[0]).toMatchObject({ status: 'not-reached', armedAt: null, skippedAt: null })
    })

    it.each<[string, BuildStep, string]>([
        ['continuous production', { action: 'produce', producer: 'capital-town-center', unit: 'villager', skipAfterSeconds: 1 }, 'in-progress'],
        ['a move that takes longer than N', { action: 'move', count: 1, from: 'sheep', to: 'wood', walkSeconds: 30, skipAfterSeconds: 1 }, 'completed'],
    ])('never skips a started step: %s', (_, step, status) => {
        const result = run([step], { inputs: { durationSeconds: 120 } })
        expect(result.steps[0]).toMatchObject({ status, startedAt: 0, skippedAt: null })
        expect(warningsOf(result, 'step-skipped')).toEqual([])
    })
})

describe('a skipped reaction', () => {
    const reaction: BuildStep = { ...offGold({ skipAfterSeconds: 20 }), trigger: { kind: 'depleted', node: 'sheep' }, reaction: true }
    const result = run([reaction, rallyTo('wood', { trigger: at(10) }), { ...sheepToGold(5), trigger: at(30) }], {
        inputs: { durationSeconds: 120, nodeAmounts: { sheep: 0 } },
    })

    it('is skipped N s after it armed, and is not started by a villager that reaches its node later', () => {
        expect(result.steps[0]).toMatchObject({ status: 'skipped', armedAt: 0, skippedAt: 20, startedAt: null })
        expect(result.steps[2].completedAt).toBe(35)
    })

    it('delays no later step before or after its skip', () => {
        expect(result.steps.slice(1).map((s) => s.startedAt)).toEqual([10, 30])
    })
})

describe('the reserve of a skipped step', () => {
    it('is released at the skip instant, so a held producer order pays then and nothing goes negative', () => {
        const game = noAutoVillagers(startingWith(2, ['capital-town-center', 'barracks', 'house', 'house', 'house'], { food: 200, wood: 100, gold: 0, stone: 0 }))
        const starts: number[] = []
        const seconds: number[] = []
        const rules: CivRules = {
            productionModifier: (base, ctx) => {
                if (ctx.entry.baseId === 'spearman') {
                    starts.push(ctx.time)
                    seconds.push(base)
                }
                return base
            },
        }
        const result = run(
            [
                { action: 'produce', producer: 'barracks', unit: 'spearman' },
                { action: 'build', building: 'barracks', from: 'sheep', skipAfterSeconds: 42 },
            ],
            { game, rules, inputs: { durationSeconds: 120, autoHouses: false } },
        )
        expect(seconds[0]).toBeLessThan(42)
        expect(result.steps[1]).toMatchObject({ status: 'skipped', waitingOn: 'resources', armedAt: 0, skippedAt: 42 })
        expect(starts.slice(0, 2)).toEqual([0, 42])
        noneNegative(result)
    })
})

describe('wait accounting and the step-skipped warning', () => {
    const result = run([sheepToGold(15), offGold({ repeat: 3, skipAfterSeconds: 10 }), offGold({ trigger: at(40), skipAfterSeconds: 15 })], { inputs: { durationSeconds: 120 } })
    const skipped = result.steps.filter((s) => s.status === 'skipped')

    it('counts the wait from armedAt to skippedAt only, in waitSeconds, waitBreakdown and waitDetails', () => {
        expect(skipped.map((s) => s.step)).toEqual([1, 3, 4])
        for (const timing of skipped) {
            const wait = timing.skippedAt! - timing.armedAt!
            expect(timing.waitSeconds).toBe(wait)
            expect(timing.waitBreakdown).toEqual({ villagers: wait })
            expect(timing.waitDetails.reduce((sum, d) => sum + d.seconds, 0)).toBe(wait)
            expect(timing.waitingOn).toBe('villagers')
            expect(timing.waitingFor).toMatchObject({ kind: 'villagers', node: 'gold' })
        }
    })

    it('gives one info warning per skipped step at its skippedAt, and no step-stuck warning for it', () => {
        expect(warningsOf(result, 'step-skipped')).toEqual(skipped.map((s) => ({ code: 'step-skipped', severity: 'info', message: expect.any(String), step: s.step, waitingOn: 'villagers', at: s.skippedAt })))
        expect(warningsOf(result, 'step-stuck')).toEqual([])
    })

    it('names the submitted step, its action and copy, the skip time, the reason and the arm time', () => {
        expect(warningsOf(result, 'step-skipped').map((w) => w.message)).toEqual([
            'step 2 (move, copy 1 of 3) was skipped at 0:10 while waiting on villagers, from 0:00.',
            'step 2 (move, copy 3 of 3) was skipped at 0:25 while waiting on villagers, from 0:15.',
            'step 3 (move) was skipped at 0:55 while waiting on villagers, from 0:40.',
        ])
    })
})

describe('shipped presets', () => {
    it.each(listBuilds().map((build) => [build.name, build] as const))('%s runs with no skip, and a timer past the run end changes nothing', (_, build) => {
        const data = dataForCiv(build.civ)
        const inputs = inputsFor(data)
        const result = simulateBuildOrder(build, data, inputs)
        expect(result.steps.length).toBeGreaterThan(0)
        expect(result.steps.every((s) => s.skippedAt === null && s.status !== 'skipped')).toBe(true)
        expect(warningsOf(result, 'step-skipped')).toEqual([])
        expect(inputs.durationSeconds).toBeLessThan(3600)
        const timed = { ...build, steps: build.steps.map((step) => ({ ...step, skipAfterSeconds: 3600 })) }
        expect(simulateBuildOrder(timed, data, inputs)).toEqual(result)
    })
})
