import { describe, expect, it } from 'vitest'
import abbasidRules from '../../data/aoe4-build-order/rules/abbasid.json'
import englishRules from '../../data/aoe4-build-order/rules/english.json'
import { civRulesFileSchema } from './data-schema'
import { SUPPORTED_EFFECT_PROPERTIES } from './effects'
import { effectiveGatherRate } from './gather'
import { GATHER_NODES } from './model'
import type { BuildOrderIssue } from './model'
import { buildOrderCatalog, checkBuildOrder, checkSimInputs } from './schema'
import { stepOptions } from './step-options'
import { textToBuildOrder } from './text-to-build'
import { ABBASID, ENGLISH, editGameData, effectStateOf, tripInputsOf } from './test-helpers'
import type { GameData } from './data'

const TC = 'capital-town-center'
const abbasidCatalog = buildOrderCatalog(ABBASID)
const englishCatalog = buildOrderCatalog(ENGLISH)

const withoutOverlay = (game: GameData) => editGameData((parts) => void (parts.civData.effects = []), game)

function cycleRate(capacity: number, rate: number, walk: number, dropOff: number): number {
    return capacity / (capacity / rate + walk + dropOff)
}

describe('Abbasid berry bonuses', () => {
    const berry = ABBASID.base.gatherNodes.berry
    const walk = berry.trip.walkSecondsTownCenter.value
    const dropOff = berry.trip.dropOffSeconds.value
    const rate = (game: GameData, node: (typeof GATHER_NODES)[number]) => effectiveGatherRate(node, effectStateOf({ data: game }), tripInputsOf(game))

    it('gathers berries at the trip-model rate with the base rate times 1.25 and the base capacity plus 3', () => {
        const bonus = rate(ABBASID, 'berry')
        expect(bonus).toBeCloseTo(cycleRate(berry.capacity.value + 3, berry.rate.value * 1.25, walk, dropOff), 12)
    })

    it.each(GATHER_NODES.filter((node) => node !== 'berry'))('leaves the Abbasid %s rate as it is without the overlay rows', (node) => {
        expect(ABBASID.civData.effects).toHaveLength(2)
        expect(rate(ABBASID, node)).toBe(rate(withoutOverlay(ABBASID), node))
    })

    it.each(GATHER_NODES)('leaves the English %s rate as it is without the overlay rows', (node) => {
        expect(rate(ENGLISH, node)).toBe(rate(withoutOverlay(ENGLISH), node))
    })

    it('keeps berryCarryCapacity a supported property listed on the berry node alone', () => {
        expect(SUPPORTED_EFFECT_PROPERTIES.has('berryCarryCapacity')).toBe(true)
        const listing = GATHER_NODES.filter((node) => ABBASID.base.gatherNodes[node].capacityProperties.includes('berryCarryCapacity'))
        expect(listing).toEqual(['berry'])
    })
})

describe('the catalog and the pickers', () => {
    it('lists boar as forbidden for Abbasid and nothing for English', () => {
        expect(abbasidCatalog.forbiddenNodes).toEqual(['boar'])
        expect(englishCatalog.forbiddenNodes).toEqual([])
    })

    it('fills the catalog pickers from the filtered step options', () => {
        for (const [game, catalog] of [[ABBASID, abbasidCatalog], [ENGLISH, englishCatalog]] as const) {
            expect(catalog.nodes).toEqual(stepOptions(game).nodes)
            expect(catalog.finiteNodes).toEqual(stepOptions(game).finiteNodes)
        }
        expect(abbasidCatalog.nodes).not.toContain('boar')
        expect(abbasidCatalog.finiteNodes).not.toContain('boar')
        expect(englishCatalog.nodes).toContain('boar')
    })

    it('gives any civ the forbidden nodes its rules file names', () => {
        const game = editGameData((parts) => void (parts.civData.forbiddenNodes = { value: ['deer', 'gold'], source: 'test', unverified: true }))
        expect(buildOrderCatalog(game).forbiddenNodes).toEqual(['deer', 'gold'])
        expect(buildOrderCatalog(game).nodes).not.toContain('gold#2')
        expect(buildOrderCatalog(game).nodes).not.toContain('deer')
    })
})

describe('the civ rules schema for forbiddenNodes', () => {
    it('rejects an id that is not a gather node', () => {
        const file = { ...abbasidRules, forbiddenNodes: { ...abbasidRules.forbiddenNodes, value: ['boar', 'iron'] } }
        expect(civRulesFileSchema.safeParse(abbasidRules).success).toBe(true)
        expect(civRulesFileSchema.safeParse(file).success).toBe(false)
    })

    it('loads a file without the field', () => {
        expect('forbiddenNodes' in englishRules).toBe(false)
        expect(civRulesFileSchema.safeParse(englishRules).success).toBe(true)
    })
})

function orderOf(civ: 'abbasid' | 'english', steps: unknown[], start: unknown = { rally: 'sheep' }): Record<string, unknown> {
    return { civ, name: 'test', start, steps }
}

const villager = { action: 'produce', producer: TC, unit: 'villager' }
const places: [string, string, (ref: string) => (civ: 'abbasid' | 'english') => unknown][] = [
    ['rally', 'produce', (ref) => (civ) => orderOf(civ, [{ ...villager, rally: ref }])],
    ['to', 'rally', (ref) => (civ) => orderOf(civ, [{ action: 'rally', producer: TC, to: ref }])],
    ['from', 'build', (ref) => (civ) => orderOf(civ, [{ action: 'build', building: 'house', from: ref }])],
    ['then', 'build', (ref) => (civ) => orderOf(civ, [{ action: 'build', building: 'house', from: 'sheep', then: ref }])],
    ['from', 'move', (ref) => (civ) => orderOf(civ, [{ action: 'move', count: 1, from: ref, to: 'wood' }])],
    ['to', 'move', (ref) => (civ) => orderOf(civ, [{ action: 'move', count: 1, from: 'sheep', to: ref }])],
    ['start.rally', 'start', (ref) => (civ) => orderOf(civ, [], { villagers: { sheep: 6 }, rally: ref })],
    ['start.villagers', 'start', (ref) => (civ) => orderOf(civ, [], { villagers: { sheep: 5, [ref]: 1 }, rally: 'sheep' })],
    ['trigger.node', 'trigger', (ref) => (civ) => orderOf(civ, [{ action: 'pause', producer: TC, trigger: { kind: 'depleted', node: ref } }])],
]

function issuesOf(value: unknown, civ: 'abbasid' | 'english'): BuildOrderIssue[] {
    const result = checkBuildOrder(value, civ === 'abbasid' ? abbasidCatalog : englishCatalog)
    return result.ok ? [] : result.issues
}

describe('boar in a node ref', () => {
    it.each(places)('is one unavailable-node issue for Abbasid in %s of a %s', (place, _action, make) => {
        const result = checkBuildOrder(make('boar')('abbasid'), abbasidCatalog)
        expect(result.ok).toBe(false)
        const issues = result.ok ? [] : result.issues
        expect(issues).toHaveLength(1)
        expect(issues[0].code).toBe('unavailable-node')
        expect(issues[0].message).toContain('Abbasid Dynasty villagers cannot gather boar')
        expect(issues[0].message).toContain(place)
    })

    it.each(places)('is accepted for English in %s of a %s', (_place, _action, make) => {
        expect(issuesOf(make('boar')('english'), 'english')).toEqual([])
    })

    it('allows a start.villagers count of 0 on Abbasid', () => {
        expect(issuesOf(orderOf('abbasid', [], { villagers: { sheep: 6, boar: 0 }, rally: 'sheep' }), 'abbasid')).toEqual([])
    })

    it('does not check inputs.nodeAmounts', () => {
        const checked = checkSimInputs({ nodeAmounts: { boar: 200 } }, abbasidCatalog)
        expect(checked.ok).toBe(true)
    })

    it.each([
        ['boar#2', 'invalid'],
        ['boar#x', 'syntax'],
    ])('keeps the existing issue for the malformed ref %s on Abbasid', (ref, code) => {
        const issues = issuesOf(places[0][2](ref)('abbasid'), 'abbasid')
        expect(issues.map((found) => found.code)).toEqual([code])
    })

    it.each(['rally', 'trigger.node'])('suggests no forbidden node for a near miss in %s', (place) => {
        const make = places.find(([name]) => name === place)![2]
        const abbasid = issuesOf(make('boer')('abbasid'), 'abbasid')
        const english = issuesOf(make('boer')('english'), 'english')
        expect(abbasid.map((found) => found.code)).toEqual(['unknown-id'])
        expect(abbasid[0].suggestion).not.toBe('boar')
        expect(english[0].suggestion).toBe('boar')
    })
})

describe('boar in a pasted Abbasid text', () => {
    const text = (civ: string) => `civ: ${civ}\nstart -> sheep\npause ${TC}\nrally ${TC} -> boar`

    it('reports unavailable-node on the line that names it', () => {
        const result = textToBuildOrder(text('abbasid'), abbasidCatalog)
        expect(result.ok ? [] : result.issues).toEqual([expect.objectContaining({ code: 'unavailable-node', line: 4 })])
    })

    it('parses and validates with the civ line English', () => {
        expect(textToBuildOrder(text('english'), englishCatalog)).toMatchObject({ ok: true })
    })
})
