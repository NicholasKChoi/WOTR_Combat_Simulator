import { describe, expect, it } from 'vitest'
import type { GameData } from '../data'
import type { BuildStep, SimulationResult, Trigger } from '../model'
import { ABBASID, ENGLISH, at, buildOrder, editGameData, sampleIndex, series, startingWith } from '../test-helpers'
import { circularityProblems, compareGuide } from './compare'
import type { Checkpoint, CheckpointTolerance, Guide } from './guide-schema'

type Step<A extends BuildStep['action']> = Extract<BuildStep, { action: A }>
type Of<K extends Checkpoint['kind']> = Extract<Checkpoint, { kind: K }>

const TOWN_CENTER = 'capital-town-center'
// A start that pays for every step of these tests at once.
const RICH = { food: 9000, wood: 9000, gold: 9000, stone: 0 }
const RICH_ENGLISH = startingWith(1, [TOWN_CENTER], RICH)
const CASTLE_ENGLISH = startingWith(3, [TOWN_CENTER, 'barracks', 'barracks', 'house'], RICH)

const FEUDAL: Of<'age'> = { id: 'feudal', at: 240, kind: 'age', age: 2 }

// Most guides here hold only the checkpoint under test beside the age 2 one every guide has.
function guideOf(steps: BuildStep[], checkpoints: Checkpoint[] = [], changes: Partial<Guide> = {}): Guide {
    const url = 'https://example.com/guide'
    return {
        slug: 'test-guide',
        title: 'Test guide',
        url,
        patch: 'any',
        readAt: '2027-01-01',
        role: 'calibration',
        build: { ...buildOrder(steps), source: url },
        checkpoints: [...checkpoints, ...(checkpoints.some((checkpoint) => checkpoint.kind === 'age' && checkpoint.age === 2) ? [] : [FEUDAL])],
        notExpressed: [],
        choices: [],
        ...changes,
    }
}

const house = (changes: Partial<Step<'build'>> = {}): Step<'build'> => ({ action: 'build', building: 'house', from: 'sheep', ...changes })
const rallyAt = (seconds: number): Step<'rally'> => ({ trigger: at(seconds), action: 'rally', producer: TOWN_CENTER, to: 'sheep' })
const villagers = (trigger?: Trigger): Step<'produce'> => ({ action: 'produce', producer: TOWN_CENTER, unit: 'villager', ...(trigger && { trigger }) })
const research = (tech: string, trigger?: Trigger): Step<'research'> => ({ action: 'research', tech, ...(trigger && { trigger }) })
// No villager gathers stone, so each copy is skipped and never starts.
const neverStarts = house({ from: 'stone', repeat: 4, skipAfterSeconds: 1 })

const building = (changes: Partial<Of<'building'>> = {}): Of<'building'> => ({ id: 'house', at: 200, kind: 'building', building: 'house', event: 'started', ...changes })
const tech = (changes: Partial<Of<'tech'>> = {}): Of<'tech'> => ({ id: 'tech', at: 200, kind: 'tech', tech: 'survival-techniques', event: 'started', ...changes })
const unit = (changes: Partial<Of<'unit'>> = {}): Of<'unit'> => ({ id: 'unit', at: 200, kind: 'unit', unit: 'villager', count: 1, ...changes })
const exception = (value: number): CheckpointTolerance => ({ value, cause: 'older-patch', reason: 'test' })

const measured = (guide: Guide, data: GameData = ENGLISH) => compareGuide(guide, data).checkpoints[0]

interface KindRow {
    steps: BuildStep[]
    checkpoint: Checkpoint
    guideValue: number
    data?: GameData
    sim: (result: SimulationResult) => number | null
    // What a likely wrong reading of the same run gives.
    wrong: (result: SimulationResult) => number | null
}

// The first build is listed first and completes last: one builder against five.
const SLOW_THEN_FAST = [house(), house({ trigger: at(5), builders: 5 })]
const REPEAT_THEN_MILL = [house({ repeat: 2 }), house({ building: 'mill', trigger: at(30) })]
const REPEAT_THEN_TECH = [house({ repeat: 2, building: 'mill' }), research('survival-techniques', at(60))]
const ONE_UNREACHED = [house({ from: 'stone', skipAfterSeconds: 5 }), house()]
const AGE_UPS = [house({ building: 'abbey-of-kings' }), house({ building: 'the-white-tower' })]
// Spearmen all the way, and the upgrade that moves the ones made so far to the next tier.
const TWO_TIERS: BuildStep[] = [{ action: 'produce', producer: 'barracks', instance: 1, unit: 'spearman' }, research('veteran-spearmen')]
const startedAt = (step: number) => (result: SimulationResult) => result.steps[step].startedAt
const completedAt = (step: number) => (result: SimulationResult) => result.steps[step].completedAt
const gathering = (time: number) => (result: SimulationResult) => result.gatherers.food[sampleIndex(result, time)]
const banked = (time: number) => (result: SimulationResult) => result.floating.food[sampleIndex(result, time)]
const alive = (time: number) => (result: SimulationResult) => 6 + series(result, 'villager')[sampleIndex(result, time)]
const reached = (age: number) => (result: SimulationResult) => result.ages.find((entry) => entry.age === age)!.reachedAt

// When one tier alone first counts enough spearmen; null when it never does.
const tierReaches = (tier: number, count: number) => (result: SimulationResult) => {
    const counts = result.unitsProduced.find((entry) => entry.baseId === 'spearman' && entry.tier === tier)!.counts
    return result.times.find((_, i) => counts[i] >= count) ?? null
}
const spearmenReach = (count: number) => (result: SimulationResult) => result.times.find((_, i) => series(result, 'spearman')[i] >= count)!
const firstBuildingPaid = (result: SimulationResult) => result.times.find((_, i) => result.spent.buildings[i] > 0)!

const KIND_ROWS: Record<string, KindRow> = {
    'age: the age it names': { steps: AGE_UPS, data: RICH_ENGLISH, checkpoint: { ...FEUDAL, id: 'castle', at: 600, age: 3 }, guideValue: 600, sim: reached(3), wrong: reached(2) },
    'building started': { steps: [house({ trigger: at(30) })], checkpoint: building(), guideValue: 200, sim: startedAt(0), wrong: completedAt(0) },
    'building completed': { steps: [house({ trigger: at(30) })], checkpoint: building({ event: 'completed' }), guideValue: 200, sim: completedAt(0), wrong: startedAt(0) },
    'building: instance 2 in time order': { steps: SLOW_THEN_FAST, checkpoint: building({ event: 'completed', instance: 2 }), guideValue: 200, sim: completedAt(0), wrong: completedAt(1) },
    'building: a starting building does not count': { steps: [house({ trigger: at(30) })], data: startingWith(1, [TOWN_CENTER, 'house'], RICH), checkpoint: building({ event: 'completed' }), guideValue: 200, sim: completedAt(0), wrong: () => 0 },
    'building: an auto-house does not count': { steps: [house({ trigger: at(150) })], checkpoint: building(), guideValue: 200, sim: startedAt(0), wrong: firstBuildingPaid },
    'building: instance 1 is the one step that reaches the event': { steps: ONE_UNREACHED, checkpoint: building(), guideValue: 200, sim: startedAt(1), wrong: startedAt(0) },
    'building: after a repeated step': { steps: REPEAT_THEN_MILL, checkpoint: building({ building: 'mill' }), guideValue: 200, sim: startedAt(2), wrong: startedAt(1) },
    'tech started: after a repeated step': { steps: REPEAT_THEN_TECH, checkpoint: tech(), guideValue: 200, sim: startedAt(2), wrong: startedAt(1) },
    'tech completed: after a repeated step': { steps: REPEAT_THEN_TECH, checkpoint: tech({ event: 'completed' }), guideValue: 200, sim: completedAt(2), wrong: completedAt(1) },
    'unit: made at the lower tier': { steps: TWO_TIERS, data: CASTLE_ENGLISH, checkpoint: unit({ unit: 'spearman', count: 2 }), guideValue: 200, sim: spearmenReach(2), wrong: tierReaches(3, 2) },
    'unit: made at both tiers': { steps: TWO_TIERS, data: CASTLE_ENGLISH, checkpoint: unit({ unit: 'spearman', count: 8 }), guideValue: 200, sim: spearmenReach(8), wrong: tierReaches(2, 8) },
    'villagers: between samples': { steps: [], checkpoint: { id: 'v', at: 17, kind: 'villagers', count: 9 }, guideValue: 9, sim: alive(15), wrong: alive(20) },
    'villagers: on a sample': { steps: [], checkpoint: { id: 'v', at: 20, kind: 'villagers', count: 9 }, guideValue: 9, sim: alive(20), wrong: alive(15) },
    'gatherers: between samples': { steps: [], checkpoint: { id: 'g', at: 23, kind: 'gatherers', resource: 'food', count: 9 }, guideValue: 9, sim: gathering(20), wrong: gathering(25) },
    'gatherers: on a sample': { steps: [], checkpoint: { id: 'g', at: 25, kind: 'gatherers', resource: 'food', count: 9 }, guideValue: 9, sim: gathering(25), wrong: gathering(20) },
    'banked: between samples': { steps: [], checkpoint: { id: 'b', at: 13, kind: 'banked', resource: 'food', amount: 100 }, guideValue: 100, sim: banked(10), wrong: banked(15) },
    'banked: on a sample': { steps: [], checkpoint: { id: 'b', at: 15, kind: 'banked', resource: 'food', amount: 100 }, guideValue: 100, sim: banked(15), wrong: banked(10) },
}

describe('compareGuide measures', () => {
    it.each(Object.entries(KIND_ROWS))('%s', (_, { steps, checkpoint, guideValue, data = ENGLISH, sim, wrong }) => {
        const { result, checkpoints } = compareGuide(guideOf(steps, [checkpoint]), data)
        const simValue = sim(result)
        if (simValue === null || simValue === wrong(result)) throw new Error('this run cannot tell the right reading from the wrong one')
        expect(checkpoints[0]).toMatchObject({ guideValue, simValue, difference: simValue - guideValue })
    })
})

describe('a checkpoint result', () => {
    // House starts are whole seconds; the guide's age 2 checkpoint is at 240 and no villager gathers stone.
    const houseAt = (guideAt: number, simAt: number, value?: number): [BuildStep[], Checkpoint] => [[house({ trigger: at(simAt) })], building({ at: guideAt, ...(value && { tolerance: exception(value) }) })]
    const stone = (guideAt: number, count: number): [BuildStep[], Checkpoint] => [[], { id: 'g', at: guideAt, kind: 'gatherers', resource: 'stone', count }]
    const villagerCount = (count: number): [BuildStep[], Checkpoint] => [[], { id: 'v', at: 20, kind: 'villagers', count }]
    // A walk of 5.4 or 5.6 s makes the house complete that much after a whole second.
    const walked = (walkSeconds: number): [BuildStep[], Checkpoint] => [[house({ trigger: at(100), walkSeconds })], building({ at: 105, event: 'completed' })]

    it.each([
        ['15 s late before Feudal', houseAt(100, 115), 'within-default', 15, 15],
        ['16 s late before Feudal', houseAt(100, 116), 'outside', 16, 15],
        ['16 s early before Feudal', houseAt(100, 84), 'outside', -16, 15],
        ['16 s late at the Feudal time', houseAt(240, 256), 'outside', 16, 15],
        ['30 s late after Feudal', houseAt(241, 271), 'within-default', 30, 30],
        ['31 s late after Feudal', houseAt(241, 272), 'outside', 31, 30],
        ['15.4 s late, rounded down', walked(5.4), 'within-default', 15, 15],
        ['15.6 s late, rounded up', walked(5.6), 'outside', 16, 15],
        ['1 villager over before Feudal', villagerCount(6), 'within-default', 1, 1],
        ['2 villagers over before Feudal', villagerCount(5), 'outside', 2, 1],
        ['2 gatherers short at the Feudal time', stone(240, 2), 'outside', -2, 1],
        ['2 gatherers short after Feudal', stone(241, 2), 'within-default', -2, 2],
        ['3 gatherers short after Feudal', stone(241, 3), 'outside', -3, 2],
        ['a miss equal to its exception', houseAt(100, 120, 20), 'within-exception', 20, 20],
        ['an early miss equal to its exception', houseAt(100, 80, 20), 'within-exception', -20, 20],
        ['a late miss over its exception', houseAt(100, 121, 20), 'outside', 21, 20],
        ['an early miss over its exception', houseAt(100, 79, 20), 'outside', -21, 20],
        ['a miss over its exception but within the default', houseAt(100, 110, 5), 'within-default', 10, 5],
    ] as const)('%s', (_, [steps, checkpoint], status, difference, tolerance) => {
        expect(measured(guideOf([...steps], [checkpoint]))).toMatchObject({ status, difference, tolerance })
    })

    it.each([
        ['without an exception', undefined, 15],
        ['with an exception', exception(900), 900],
    ])('is not reached when its event never happens, %s', (_, allowed, tolerance) => {
        const checkpoint = building({ instance: 2, ...(allowed && { tolerance: allowed }) })
        expect(measured(guideOf(ONE_UNREACHED, [checkpoint]))).toMatchObject({ status: 'not-reached', simValue: null, difference: null, tolerance })
    })

    it('is only reported, with no tolerance, for banked', () => {
        expect(measured(guideOf([], [{ id: 'b', at: 15, kind: 'banked', resource: 'food', amount: 9000 }]))).toMatchObject({ status: 'reported', tolerance: null })
    })
})

describe('compareGuide problems', () => {
    it.each([
        ['an exception whose miss is within the default', [house()], building({ at: 10, tolerance: exception(20) }), 'checkpoint "house": has a tolerance exception, but its miss is within the default'],
        ['an unknown building', [], building({ building: 'castle-of-sand' }), 'checkpoint "house": English has no building "castle-of-sand"'],
        ['an unknown tech', [], tech({ tech: 'alchemy-of-sand' }), 'checkpoint "tech": English has no tech "alchemy-of-sand"'],
        ['an unknown unit', [], unit({ unit: 'sand-golem' }), 'checkpoint "unit": English has no unit "sand-golem"'],
        ['a building the build never makes', [], building(), 'checkpoint "house": no step of the build makes building "house"'],
        ['a tech the build never makes', [], tech(), 'checkpoint "tech": no step of the build makes tech "survival-techniques"'],
        ['a unit the build never makes', [], unit({ unit: 'spearman' }), 'checkpoint "unit": no step of the build makes unit "spearman"'],
        ['fewer copies than the instance', [house({ repeat: 2 })], building({ instance: 3 }), 'checkpoint "house": the build makes 2 of building "house", fewer than instance 3'],
        ['a broken circularity rule', [house(), rallyAt(200)], building(), 'checkpoint "house": step 2 has a time trigger at its time, 200 s'],
    ])('has one line for %s', (_, steps, checkpoint, problem) => {
        expect(compareGuide(guideOf(steps, [checkpoint]), ENGLISH).problems).toEqual([problem])
    })

    it.each([
        ['an exception whose miss is over the default', [house()], building({ tolerance: exception(200) })],
        ['an exception on a checkpoint not reached', ONE_UNREACHED, building({ instance: 2, tolerance: exception(20) })],
        ['a repeated step that makes every instance', [house({ repeat: 2 })], building({ instance: 2 })],
    ])('has no line for %s', (_, steps, checkpoint) => {
        expect(compareGuide(guideOf(steps, [checkpoint]), ENGLISH).problems).toEqual([])
    })
})

describe('circularityProblems', () => {
    const problemsOf = (guide: Guide, data: GameData = RICH_ENGLISH) => circularityProblems(guide, compareGuide(guide, data).result)
    const abbey = (trigger?: Trigger) => house({ building: 'abbey-of-kings', ...(trigger && { trigger }) })
    const wing = (trigger?: Trigger) => [house({ building: 'house-of-wisdom' }), research('economic-wing', trigger)]
    const mill = house({ building: 'mill' })
    const RICH_ABBASID = editGameData((parts) => void (parts.civData.startingState.resources.value = RICH), ABBASID)
    const atItsTime = (id: string, step: number, seconds: number) => `checkpoint "${id}": step ${step} has a time trigger at its time, ${seconds} s`
    const timed = (id: string, step: number) => `checkpoint "${id}": step ${step}, which causes it, has a time trigger`
    const held = (id: string, step: number, clock: number, seconds: number) => `checkpoint "${id}": step ${step}, which causes it, starts no later than the ${seconds} s trigger of step ${clock}`

    it.each([
        ['a time trigger at a checkpoint time', [villagers(), rallyAt(60)], { id: 'v', at: 60, kind: 'villagers', count: 9 }, [atItsTime('v', 2, 60)]],
        ['a time trigger on the landmark of an age', [abbey(at(30))], FEUDAL, [timed('feudal', 1)]],
        ['a time trigger on a landmark after a repeated step', [house({ repeat: 3 }), abbey(at(30))], FEUDAL, [timed('feudal', 2)]],
        ['a time trigger on a building', [house({ trigger: at(30) })], building(), [timed('house', 1)]],
        ['a time trigger on the second build step of a building at instance 2', [house(), house({ trigger: at(30) })], building({ instance: 2 }), [timed('house', 2)]],
        ['a time trigger on a tech', [mill, research('survival-techniques', at(60))], tech(), [timed('tech', 2)]],
        ['a time trigger on a unit', [villagers(at(30))], unit(), [timed('unit', 1)]],
        ['a time trigger on the second produce step of a unit', [villagers(), villagers(at(30))], unit(), [timed('unit', 2)]],
        ['an age held to an earlier clock', [rallyAt(30), abbey()], FEUDAL, [held('feudal', 2, 1, 30)]],
        ['only the later of two steps held to an earlier clock', [house(), rallyAt(30), house()], building(), [held('house', 3, 2, 30)]],
        ['both copies of a repeated step held to an earlier clock, once', [rallyAt(30), house({ repeat: 2 })], building(), [held('house', 2, 1, 30)]],
        ['a building held to an earlier clock, after a repeated step', [neverStarts, rallyAt(30), house({ building: 'mill' })], building({ building: 'mill' }), [held('house', 3, 2, 30)]],
        ['a tech held to an earlier clock, after a repeated step', [mill, neverStarts, rallyAt(60), research('survival-techniques')], tech(), [held('tech', 4, 3, 60)]],
        ['a unit held to an earlier clock, after a repeated step', [neverStarts, rallyAt(20), villagers()], unit(), [held('unit', 3, 2, 20)]],
    ] satisfies [string, BuildStep[], Checkpoint, string[]][])('has a line for %s', (_, steps, checkpoint, problems) => {
        expect(problemsOf(guideOf(steps, [checkpoint]))).toEqual(problems)
    })

    it('has a line for a time trigger on the age-up research of an age', () => {
        const guide = guideOf([], [FEUDAL], { build: { civ: 'abbasid', name: 'test', start: { rally: 'sheep' }, steps: wing(at(200)) } })
        expect(problemsOf(guide, RICH_ABBASID)).toEqual([timed('feudal', 2)])
    })

    it.each([
        ['causes with no trigger', [abbey(), house(), mill, research('survival-techniques')], building()],
        ['a cause that starts after an earlier clock', [rallyAt(30), house({ trigger: { kind: 'villagers', count: 8 } })], building()],
        ['a clock on a step after the cause', [house(), rallyAt(30)], building()],
        ['a villagers trigger at the count of a villagers checkpoint', [house({ trigger: { kind: 'villagers', count: 8 } })], { id: 'v', at: 60, kind: 'villagers', count: 8 }],
        ['a cause that never starts', [rallyAt(30), house({ from: 'stone' })], building()],
    ] satisfies [string, BuildStep[], Checkpoint][])('has no line for %s', (_, steps, checkpoint) => {
        expect(problemsOf(guideOf(steps, [checkpoint]))).toEqual([])
    })

    it('does not take a step that completes together with the age-up as its cause', () => {
        // The Abbey starts with the 7th villager at 20 s and takes 175 s longer than a house.
        const guide = guideOf([abbey({ kind: 'villagers', count: 7 }), house({ trigger: at(195) })], [FEUDAL])
        const { result } = compareGuide(guide, RICH_ENGLISH)
        if (result.steps[1].completedAt !== reached(2)(result)) throw new Error('the house and the age-up complete at different times')
        expect(circularityProblems(guide, result)).toEqual([])
    })
})

describe('the run of compareGuide', () => {
    it.each([
        ['houses are built by default', undefined, 21],
        ['autoHouses false leaves the 10 supply of the Town Center', { autoHouses: false }, 9],
    ])('%s', (_, inputs, simValue) => {
        expect(measured(guideOf([], [{ id: 'v', at: 300, kind: 'villagers', count: 20 }], inputs && { inputs }))).toMatchObject({ simValue })
    })

    it.each([
        ['300 s past the last checkpoint', 240, 540],
        ['at most 3600 s', 3400, 3600],
    ])('lasts %s', (_, lastAt, durationSeconds) => {
        expect(compareGuide(guideOf([], [{ ...FEUDAL, at: lastAt }]), ENGLISH).result.durationSeconds).toBe(durationSeconds)
    })

    it('measures a checkpoint reached after the last checkpoint time', () => {
        expect(measured(guideOf([house({ trigger: at(530) })], [building()]))).toMatchObject({ simValue: 530 })
    })

    it('throws an error naming the guide and the issue when its build fails the catalog check', () => {
        expect(() => compareGuide(guideOf([house({ building: 'castle-of-sand' })]), ENGLISH)).toThrow(/^guide "test-guide": .*unknown building "castle-of-sand"/)
    })
})
