import { describe, expect, it } from 'vitest'
import abbasidSnapshot from '../../data/aoe4-build-order/aoe4world/abbasid.json'
import englishSnapshot from '../../data/aoe4-build-order/aoe4world/english.json'
import baseRules from '../../data/aoe4-build-order/rules/base.json'
import abbasidRules from '../../data/aoe4-build-order/rules/abbasid.json'
import englishRules from '../../data/aoe4-build-order/rules/english.json'
import { NO_CIV_RULES, civRules } from './civ-rules'
import { buildGameData, loadGameData } from './data'
import type { BaseRules, CivData, Snapshot } from './data'
import { civRulesFileSchema } from './data-schema'
import type { CivId } from './model'
import { ABBASID, ENGLISH } from './test-helpers'

const KINDS = ['units', 'buildings', 'technologies', 'upgrades'] as const
const entriesOf = (snapshot: Snapshot) => KINDS.flatMap((kind) => snapshot[kind])
const abbasidInputs = () => ({
    snapshot: structuredClone(abbasidSnapshot) as unknown as Snapshot,
    base: structuredClone(baseRules) as unknown as BaseRules,
    civData: structuredClone(abbasidRules) as unknown as CivData,
})
const override = (value: number) => ({ value, source: 'test', unverified: true })

describe('loadGameData for abbasid', () => {
    it('builds the Abbasid civ with the same source as English', () => {
        expect(ABBASID.civ).toBe('abbasid')
        expect(ABBASID.source).toEqual(ENGLISH.source)
    })

    it('returns the same instance on every call', () => {
        expect(loadGameData('abbasid')).toBe(ABBASID)
        expect(loadGameData('abbasid')).not.toBe(ENGLISH)
    })

    it('freezes the shared data so a write throws', () => {
        expect(() => {
            ABBASID.civData.startingState.age.value = 2
        }).toThrow(TypeError)
        expect(() => {
            ABBASID.byId.get('house-of-wisdom-2')!.age = 3
        }).toThrow(TypeError)
    })

    it('still throws for a civ with no data', () => {
        expect(() => loadGameData('x' as CivId)).toThrow(Error)
        expect(() => loadGameData('constructor' as CivId)).toThrow(Error)
    })
})

describe('abbasid rules file', () => {
    it('passes the civ rules schema', () => {
        const result = civRulesFileSchema.safeParse(abbasidRules)
        expect(result.success ? [] : result.error.issues).toEqual([])
    })

    it('gives every hand value a source and a verified flag', () => {
        const found: string[] = []
        const walk = (node: unknown, path: string) => {
            if (node === null || typeof node !== 'object') return
            const obj = node as Record<string, unknown>
            if ('value' in obj) {
                found.push(path)
                expect(typeof obj.source, path).toBe('string')
                expect((obj.source as string).length, path).toBeGreaterThan(0)
                expect(typeof obj.unverified, path).toBe('boolean')
            }
            for (const [key, child] of Object.entries(obj)) walk(child, `${path}.${key}`)
        }
        walk(abbasidRules, 'abbasid')
        expect(found).toHaveLength(25)
    })

    it('starts at age 1 with a capital town center that supplies, and a single scout', () => {
        const { startingState } = ABBASID.civData
        expect(startingState.age.value).toBe(1)
        expect(startingState.buildings.value).toEqual(['capital-town-center'])
        expect(startingState.units.value).toEqual({ scout: 1 })
        for (const baseId of startingState.buildings.value) {
            expect(ABBASID.supply.has(baseId), baseId).toBe(true)
        }
        for (const baseId of ABBASID.supply.keys()) {
            expect(ABBASID.byBaseId.get(baseId)?.[0].type, baseId).toBe('building')
        }
        expect([...ABBASID.supply.keys()].sort()).toEqual(['capital-town-center', 'house', 'town-center'])
    })

    it('models no effects and no upgrade targets', () => {
        expect(ABBASID.civData.effects).toEqual([])
        expect(ABBASID.civData.upgradeTargets).toEqual({})
        expect(ABBASID.upgradeTargets.size).toBe(0)
    })
})

describe('entryAgeOverrides', () => {
    it('reports age 1 for the House of Wisdom in both indexes while the imported file keeps its upstream age', () => {
        const imported = abbasidSnapshot.buildings.find((e) => e.id === 'house-of-wisdom-2')!
        expect(imported.age).not.toBe(1)
        expect(ABBASID.byId.get('house-of-wisdom-2')?.age).toBe(1)
        expect(ABBASID.byBaseId.get('house-of-wisdom')?.map((e) => e.age)).toEqual([1])
    })

    it('replaces every tier of the baseId in both indexes without editing the snapshot object', () => {
        const { snapshot, base, civData } = abbasidInputs()
        const tiersBefore = entriesOf(snapshot).filter((e) => e.baseId === 'house-of-wisdom')
        civData.entryAgeOverrides = { 'house-of-wisdom': override(3) }
        const built = buildGameData('abbasid', snapshot, base, civData)
        expect(built.byBaseId.get('house-of-wisdom')?.map((e) => e.age)).toEqual(tiersBefore.map(() => 3))
        for (const tier of tiersBefore) {
            expect(built.byId.get(tier.id)?.age).toBe(3)
            expect(tier.age).toBe(2)
        }
        expect(built.byBaseId.get('house-of-wisdom')?.[0]).toBe(built.byId.get('house-of-wisdom-2'))
    })

    it('overrides every tier of a baseId that has several', () => {
        const snapshot = structuredClone(englishSnapshot) as unknown as Snapshot
        const tiers = entriesOf(snapshot).filter((e) => e.baseId === 'man-at-arms')
        expect(tiers.length).toBeGreaterThan(1)
        const civData = structuredClone(englishRules) as unknown as CivData
        civData.entryAgeOverrides = { 'man-at-arms': override(4) }
        const built = buildGameData('english', snapshot, structuredClone(baseRules) as unknown as BaseRules, civData)
        expect(built.byBaseId.get('man-at-arms')?.map((e) => e.age)).toEqual(tiers.map(() => 4))
        for (const tier of tiers) {
            expect(built.byId.get(tier.id)?.age).toBe(4)
        }
    })

    it('throws for a key that names no baseId in the snapshot', () => {
        const { snapshot, base, civData } = abbasidInputs()
        civData.entryAgeOverrides = { 'house-of-wisdom-2': override(1) }
        expect(() => buildGameData('abbasid', snapshot, base, civData)).toThrow('entryAgeOverrides: unknown entry "house-of-wisdom-2"')
    })

    it('leaves English entries at their snapshot ages', () => {
        expect(ENGLISH.civData.entryAgeOverrides).toBeUndefined()
        for (const entry of entriesOf(englishSnapshot as unknown as Snapshot)) {
            expect(ENGLISH.byId.get(entry.id)?.age, entry.id).toBe(entry.age)
        }
    })

    it.each([
        ['zero', override(0)],
        ['five', override(5)],
        ['a non-integer', override(1.5)],
        ['a missing source', { value: 1, unverified: true }],
    ])('is rejected by the rules schema with %s', (_name, hand) => {
        const file = { ...abbasidRules, entryAgeOverrides: { 'house-of-wisdom': hand } }
        expect(civRulesFileSchema.safeParse(file).success).toBe(false)
    })

    it('is accepted by the rules schema when absent', () => {
        expect('entryAgeOverrides' in englishRules).toBe(false)
        expect(civRulesFileSchema.safeParse(englishRules).success).toBe(true)
    })
})

describe('techRequires and researchGrants', () => {
    const valuesOf = <T,>(rows: Record<string, { value: T }> | undefined) => Object.fromEntries(Object.entries(rows ?? {}).map(([key, hand]) => [key, hand.value]))
    const hand = <T,>(value: T) => ({ value, source: 'test', unverified: true })

    it('gates each wing technology behind its House of Wisdom wing', () => {
        expect(valuesOf(ABBASID.civData.techRequires)).toEqual({
            'fertile-crescent': 'economic-wing',
            agriculture: 'economic-wing',
            'improved-processing': 'economic-wing',
            'boot-camp': 'military-wing',
            'composite-bows': 'military-wing',
            'camel-support': 'military-wing',
            'preservation-of-knowledge': 'culture-wing',
            algebra: 'culture-wing',
            'public-libraries': 'culture-wing',
            'city-planning': 'administration-wing',
            'siege-directive': 'administration-wing',
            'grand-bazaar': 'administration-wing',
        })
    })

    it('grants units for each Military Wing tier only, the tier 4 grant unverified', () => {
        expect(valuesOf(ABBASID.civData.researchGrants)).toEqual({
            'military-wing-1': { spearman: 2, archer: 2 },
            'military-wing-2': { 'camel-rider': 2 },
            'military-wing-3': { handcannoneer: 3 },
            'military-wing-4': { handcannoneer: 3 },
        })
        expect(Object.entries(ABBASID.civData.researchGrants!).map(([id, row]) => [id, row.unverified])).toEqual([
            ['military-wing-1', false],
            ['military-wing-2', false],
            ['military-wing-3', false],
            ['military-wing-4', true],
        ])
    })

    it('is absent from the English rules file and its GameData', () => {
        expect(['techRequires' in englishRules, 'researchGrants' in englishRules]).toEqual([false, false])
        expect([ENGLISH.civData.techRequires, ENGLISH.civData.researchGrants]).toEqual([undefined, undefined])
    })

    it.each<[string, (civData: CivData) => void, string]>([
        ['a techRequires key that is no tech', (c) => void (c.techRequires = { 'no-such-tech': hand('military-wing') }), 'techRequires: unknown tech "no-such-tech"'],
        ['a techRequires value that is no tech', (c) => void (c.techRequires = { 'boot-camp': hand('house-of-wisdom') }), 'techRequires: unknown tech "house-of-wisdom"'],
        ['a researchGrants key that is no entry id', (c) => void (c.researchGrants = { 'military-wing': hand({ spearman: 1 }) }), 'researchGrants: unknown entry "military-wing"'],
        ['a granted baseId that is a building', (c) => void (c.researchGrants = { 'military-wing-1': hand({ barracks: 1 }) }), 'researchGrants: unknown unit "barracks"'],
    ])('throws on load for %s', (_, edit, message) => {
        const { snapshot, base, civData } = abbasidInputs()
        edit(civData)
        expect(() => buildGameData('abbasid', snapshot, base, civData)).toThrow(message)
    })

    it.each([
        ['a grant count of 0', { researchGrants: { 'military-wing-1': hand({ spearman: 0 }) } }],
        ['a non-integer grant count', { researchGrants: { 'military-wing-1': hand({ spearman: 1.5 }) } }],
        ['a grant row missing source', { researchGrants: { 'military-wing-1': { value: { spearman: 1 }, unverified: true } } }],
        ['a requirement row missing unverified', { techRequires: { 'boot-camp': { value: 'military-wing', source: 'test' } } }],
    ])('is rejected by the rules schema with %s', (_, fields) => {
        expect(civRulesFileSchema.safeParse({ ...abbasidRules, ...fields }).success).toBe(false)
    })
})

describe('civRules', () => {
    it('returns the empty rule set for both civs', () => {
        expect(civRules('abbasid')).toBe(NO_CIV_RULES)
        expect(civRules('english')).toBe(NO_CIV_RULES)
    })
})
