import { describe, expect, it } from 'vitest'
import { ABBASID_RULES } from './abbasid-rules'
import type { CivRuleContext, CivRules } from './civ-rules'
import { NO_CIV_RULES } from './civ-rules'
import { constructionSeconds } from './construction'
import type { GameData } from './data'
import { planAutoHouse } from './houses'
import type { BuildOrder, BuildStart, BuildStep, SimInputs } from './model'
import { resolveSimInputs } from './schema'
import { simulateBuildOrder } from './simulate'
import type { EngineState } from './simulate'
import { ABBASID, ENGLISH, INFINITE_NODES, at, editGameData, effectStateOf, inputsFor, run, sampleIndex, startingWith } from './test-helpers'

const goldenAge = ABBASID.civData.goldenAge!
const [tier1, tier2] = goldenAge.tiers
const g = tier1.gatherRate!
const c = tier2.constructionRate!
const boost = goldenAge.boost

const plenty = { food: 20000, wood: 20000, gold: 20000, stone: 20000 }
const inputs = { autoHouses: false, nodeAmounts: INFINITE_NODES, durationSeconds: 400 }
const onWood: BuildStart = { villagers: { wood: 6 }, rally: 'wood' }
const WALK = 10

// The capital town center, a House of Wisdom when asked, and mining camps up to count buildings of the count class.
function counted(count: number, houseOfWisdom = true): string[] {
    const named = houseOfWisdom ? ['capital-town-center', 'house-of-wisdom'] : ['capital-town-center']
    return [...named, ...Array<string>(count - named.length).fill('mining-camp')]
}

function abbasidStarting(buildings: string[]): GameData {
    return editGameData((parts) => {
        parts.civData.startingState.buildings.value = buildings
        parts.civData.startingState.resources.value = plenty
    }, ABBASID)
}

const build = (building: string, builders = 1, extra: Partial<Extract<BuildStep, { action: 'build' }>> = {}): BuildStep => ({
    action: 'build',
    building,
    builders,
    from: 'wood',
    then: 'wood',
    walkSeconds: WALK,
    ...extra,
})

const round = (value: number) => Math.round(value * 1e9) / 1e9
const distinct = (values: number[]) => [...new Set(values.map(round))].sort()

// The Abbasid rules with the gather factor of every call recorded as [time, factor].
function recordingGather(seen: [number, number][]): CivRules {
    return {
        ...ABBASID_RULES,
        gatherRateModifier(rate, ctx) {
            const modified = ABBASID_RULES.gatherRateModifier!(rate, ctx)
            seen.push([ctx.time, modified / rate])
            return modified
        },
    }
}

function factorsSplitAt(seen: [number, number][], time: number): { before: number[]; from: number[] } {
    return {
        before: distinct(seen.filter(([t]) => t < time).map(([, f]) => f)),
        from: distinct(seen.filter(([t]) => t >= time).map(([, f]) => f)),
    }
}

type HookCtx = CivRuleContext & { node: 'wood'; baseId: string; state: ReturnType<typeof effectStateOf> }

// A hook context on Abbasid data with count class buildings, plus houses and farms that must not count.
function ctxOf(countedBuildings: number, options: { share?: number; researched?: string[]; houseOfWisdom?: boolean } = {}): HookCtx {
    const houseOfWisdom = options.houseOfWisdom ?? true
    const buildings = new Map<string, number>([['house', countedBuildings], ['farm', countedBuildings]])
    for (const baseId of counted(countedBuildings, houseOfWisdom)) {
        buildings.set(baseId, (buildings.get(baseId) ?? 0) + 1)
    }
    const influenceCoverage = options.share === undefined ? { mill: 1 } : { mill: 1, 'house-of-wisdom': options.share }
    return {
        data: ABBASID,
        inputs: { influenceCoverage } as unknown as SimInputs,
        time: 0,
        node: 'wood',
        baseId: 'house',
        state: effectStateOf({ data: ABBASID, buildings, researched: new Set(options.researched ?? []) }),
    }
}

const gatherFactor = (ctx: HookCtx) => ABBASID_RULES.gatherRateModifier!(1, ctx)
const constructionDivisor = (ctx: HookCtx) => 1 / ABBASID_RULES.constructionModifier!(1, ctx)

describe('Golden Age tiers in a run', () => {
    it('reach tier 1 at the completion instant of the building that makes the count, counting the starting capital town center and no house or farm', () => {
        const houses = Array<string>(tier1.buildings).fill('house')
        const farms = Array<string>(tier1.buildings).fill('farm')
        const game = abbasidStarting([...counted(tier1.buildings - 1), ...houses, ...farms])
        const seen: [number, number][] = []
        const result = run([build('mill')], { game, start: onWood, inputs, rules: recordingGather(seen) })
        const done = result.steps[0].completedAt!
        expect(factorsSplitAt(seen, done)).toEqual({ before: [1], from: [round(g)] })
        const unmodified = run([build('mill')], { game, start: onWood, inputs, rules: NO_CIV_RULES })
        const i = sampleIndex(result, Math.ceil(done / 5) * 5)
        expect(round(result.gatherRates.wood[i] / unmodified.gatherRates.wood[i])).toBe(round(g))
    })

    it('at tier 2 divide the build time of a construction started afterwards but not its walk, keep the tier 1 gather rate, and leave a construction already started as it was', () => {
        expect(tier2.gatherRate).toBeUndefined()
        const game = abbasidStarting(counted(tier2.buildings - 1))
        const seen: [number, number][] = []
        const steps = [build('mill'), build('town-center'), build('lumber-camp', 2, { trigger: at(60) })]
        const result = run(steps, { game, start: onWood, inputs, rules: recordingGather(seen) })
        const [mill, townCenter, camp] = result.steps
        const seconds = (baseId: string, builders: number) => constructionSeconds(ABBASID.byBaseId.get(baseId)![0].costs.time, builders, ABBASID)
        expect([townCenter.startedAt, mill.completedAt! < camp.startedAt!, townCenter.completedAt! > mill.completedAt!]).toEqual([0, true, true])
        expect(townCenter.completedAt! - townCenter.startedAt!).toBeCloseTo(WALK + seconds('town-center', 1), 9)
        expect(camp.completedAt! - camp.startedAt!).toBeCloseTo(WALK + seconds('lumber-camp', 2) / c, 9)
        expect(factorsSplitAt(seen, mill.completedAt!).from).toEqual([round(g)])
    })

    it('apply from the instant a House of Wisdom completes and not while none is complete', () => {
        const game = abbasidStarting(counted(tier1.buildings, false))
        const seen: [number, number][] = []
        const result = run([build('house-of-wisdom')], { game, start: onWood, inputs, rules: recordingGather(seen) })
        const done = result.steps[0].completedAt!
        expect(factorsSplitAt(seen, done)).toEqual({ before: [1], from: [round(g)] })
    })

    it('take the Administration Wing boost from its completion instant', () => {
        const game = abbasidStarting(counted(tier1.buildings))
        const seen: [number, number][] = []
        const result = run([{ action: 'research', tech: 'administration-wing' }], { game, start: onWood, inputs, rules: recordingGather(seen) })
        const done = result.steps[0].completedAt!
        expect(factorsSplitAt(seen, done)).toEqual({ before: [round(g)], from: [round(1 + (g - 1) * boost)] })
    })
})

describe('Golden Age points', () => {
    it.each([
        ['no House of Wisdom gives no tier however many buildings count', ctxOf(2 * tier2.buildings, { houseOfWisdom: false }), 1, 1],
        ['one fewer than tier 1 gives no tier', ctxOf(tier1.buildings - 1), 1, 1],
        ['tier 1 gives its gather rate and no construction rate', ctxOf(tier1.buildings), g, 1],
        ['tier 2 keeps the tier 1 gather rate and adds its construction rate', ctxOf(tier2.buildings), g, c],
        ['an absent house-of-wisdom share counts in full', ctxOf(tier2.buildings, { share: undefined }), g, c],
        ['a share of 0.5 floors an odd count below tier 1', ctxOf(2 * tier1.buildings - 1, { share: 0.5 }), 1, 1],
        ['a share of 0.5 halves the count', ctxOf(2 * tier1.buildings, { share: 0.5 }), g, 1],
        ['a share of 0 gives no tier', ctxOf(2 * tier2.buildings, { share: 0 }), 1, 1],
        ['the Administration Wing with no tier changes nothing', ctxOf(tier1.buildings - 1, { researched: ['administration-wing'] }), 1, 1],
        ['the Administration Wing boosts the tier 1 bonus part', ctxOf(tier1.buildings, { researched: ['administration-wing'] }), 1 + (g - 1) * boost, 1],
        ['the Administration Wing boosts both bonus parts at tier 2', ctxOf(tier2.buildings, { researched: ['administration-wing'] }), 1 + (g - 1) * boost, 1 + (c - 1) * boost],
    ])('%s', (_name, ctx, gather, construction) => {
        expect(round(gatherFactor(ctx))).toBe(round(gather))
        expect(round(constructionDivisor(ctx))).toBe(round(construction))
    })
})

describe('constructionModifier', () => {
    const mill = ABBASID.byBaseId.get('mill')![0]
    const millSeconds = constructionSeconds(mill.costs.time, 1, ABBASID)
    const durationOf = (rules: CivRules) => {
        const step = run([build('mill')], { game: abbasidStarting(['capital-town-center']), start: onWood, inputs, rules }).steps[0]
        return step.completedAt! - step.startedAt!
    }

    it('sets the engine build time, walk added after, and the unmodified one when unset', () => {
        expect(durationOf({ constructionModifier: (seconds) => seconds * 2 })).toBeCloseTo(WALK + 2 * millSeconds, 9)
        expect(durationOf({})).toBeCloseTo(WALK + millSeconds, 9)
    })

    it.each([0, -1, NaN, Infinity])('returning %s makes the run throw naming the building', (value) => {
        expect(() => durationOf({ constructionModifier: () => value })).toThrow(`construction time for "mill" must be a positive finite number, got ${value}`)
    })

    it('moves the auto-house horizon past an arriving building, which changes the house count', () => {
        const stateOf = (rules: CivRules) =>
            ({ data: ENGLISH, rules, population: 10, supply: 10, time: 0, age: 1, buildings: new Map(), researched: new Set(), researchedIds: new Set(), coverage: {} }) as unknown as EngineState
        const englishInputs = inputsFor(ENGLISH)
        const house = ENGLISH.byBaseId.get('house')![0]
        // Walk plus build time of one house: the horizon with the house cost already banked.
        const lead = englishInputs.walkSeconds + constructionSeconds(house.costs.time, englishInputs.houseBuilders, ENGLISH)
        const demand = {
            pending: [{ supply: 10, completesAt: 2 * lead }],
            populationPerSecond: 1 / lead,
            bank: { food: 0, wood: house.costs.wood, gold: 0, stone: 0 },
            income: { food: 0, wood: 0, gold: 0, stone: 0 },
        }
        const seen: string[] = []
        const slower: CivRules = { constructionModifier: (seconds, ctx) => (seen.push(ctx.baseId), seconds * 3) }
        expect(planAutoHouse(stateOf({}), englishInputs, ENGLISH, demand)).toBe(1)
        expect(planAutoHouse(stateOf(slower), englishInputs, ENGLISH, demand)).toBe(0)
        expect(seen).toEqual(['house'])
    })
})

describe('the value hooks state', () => {
    it('shows the buildings and research completed at the instant of the call', () => {
        const game = startingWith(1, ['capital-town-center', 'mill', 'house'], plenty)
        const gathers: [number, number, boolean][] = []
        const constructions: [number, string, number][] = []
        const rules: CivRules = {
            gatherRateModifier(rate, ctx) {
                gathers.push([ctx.time, ctx.state.buildings.get('lumber-camp') ?? 0, ctx.state.researched.has('wheelbarrow')])
                return rate
            },
            constructionModifier(seconds, ctx) {
                constructions.push([ctx.time, ctx.baseId, ctx.state.buildings.get('lumber-camp') ?? 0])
                return seconds
            },
        }
        const steps: BuildStep[] = [
            { action: 'research', tech: 'wheelbarrow' },
            build('lumber-camp', 1, { then: 'sheep', walkSeconds: 0 }),
            build('mining-camp', 1, { from: 'sheep', then: 'sheep', walkSeconds: 0 }),
        ]
        const result = run(steps, { game, start: onWood, inputs, rules })
        const [research, camp] = result.steps
        expect(constructions).toEqual([
            [0, 'lumber-camp', 0],
            [camp.completedAt, 'mining-camp', 1],
        ])
        expect(gathers.find(([t]) => t === camp.completedAt)?.[1]).toBe(1)
        expect(gathers.filter(([t]) => t < camp.completedAt!).every(([, count]) => count === 0)).toBe(true)
        expect(gathers.find(([t]) => t === research.completedAt)?.[2]).toBe(true)
        expect(gathers.filter(([t]) => t < research.completedAt!).some(([, , researched]) => researched)).toBe(false)
    })

    // A type check: the typecheck fails here once startingState's context gains a state.
    it('is not part of the startingState context', () => {
        const rules: CivRules = {
            startingState(start, ctx) {
                // @ts-expect-error startingState runs before any engine state exists.
                void ctx.state
                return start
            },
        }
        run([], { rules })
    })
})

describe('the house-of-wisdom share through simulateBuildOrder', () => {
    const game = abbasidStarting(counted(tier1.buildings))
    const order: BuildOrder = { civ: 'abbasid', name: 'Golden Age share', start: onWood, steps: [] }
    const simulate = (overrides: unknown, rules?: CivRules) => simulateBuildOrder(order, game, inputsFor(game, { ...inputs, ...(overrides as object) }), rules)

    it('gives the tier 1 gather bonus by default and none at a share of 0', () => {
        const byDefault = simulate({})
        const none = simulate({ influenceCoverage: { 'house-of-wisdom': 0 } })
        const i = sampleIndex(byDefault, 5)
        expect(none.gatherRates).toEqual(simulate({}, NO_CIV_RULES).gatherRates)
        expect(round(byDefault.gatherRates.wood[i] / none.gatherRates.wood[i])).toBe(round(g))
    })

    it('keeps the out-of-range input issue for a share above 1', () => {
        const result = resolveSimInputs({ influenceCoverage: { 'house-of-wisdom': 1.5 } }, game)
        expect(result.ok ? [] : result.issues.map((issue) => [issue.code, issue.message])).toEqual([['out-of-range', 'inputs.influenceCoverage.house-of-wisdom: 1.5 is outside 0..1']])
    })
})
