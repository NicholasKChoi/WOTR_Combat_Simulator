import { describe, expect, it } from 'vitest'
import { unknownCostKeys } from '../../data/aoe4-build-order/snapshot-source.mjs'
import englishSnapshot from '../../data/aoe4-build-order/aoe4world/english.json'
import baseRules from '../../data/aoe4-build-order/rules/base.json'
import englishRules from '../../data/aoe4-build-order/rules/english.json'
import { BaseRules, CivData, GameData, Snapshot, SnapshotEntry, buildGameData, loadGameData } from './data'
import { baseRulesFileSchema, civRulesFileSchema, snapshotFileSchema } from './data-schema'
import { SUPPORTED_EFFECT_PROPERTIES } from './effects'
import { FINITE_GATHER_NODES } from './model'
import type { CivId, GatherNodeId } from './model'

const KINDS = ['units', 'buildings', 'technologies', 'upgrades'] as const
const GATHER_NODES: GatherNodeId[] = ['sheep', 'berry', 'deer', 'boar', 'farm', 'wood', 'gold', 'stone']

const data = loadGameData('english')

function freshInputs() {
    return {
        snapshot: structuredClone(englishSnapshot) as unknown as Snapshot,
        base: structuredClone(baseRules) as unknown as BaseRules,
        civData: structuredClone(englishRules) as unknown as CivData,
    }
}

function handValues(node: unknown, path: string, found: { path: string; value: Record<string, unknown> }[] = []) {
    if (node !== null && typeof node === 'object') {
        if (!Array.isArray(node) && 'value' in node) {
            found.push({ path, value: node as Record<string, unknown> })
        }
        for (const [key, child] of Object.entries(node)) {
            handValues(child, `${path}.${key}`, found)
        }
    }
    return found
}

function resolves(baseId: string) {
    return (data.byBaseId.get(baseId) ?? []).length > 0
}

// Never called: it only has to type-check, which it does while byId is a ReadonlyMap.
function byIdIsReadOnly(game: GameData, entry: SnapshotEntry) {
    // @ts-expect-error byId is typed ReadonlyMap
    game.byId.set('x', entry)
}
void byIdIsReadOnly

describe('data file schemas', () => {
    const files = {
        snapshot: [snapshotFileSchema, englishSnapshot],
        base: [baseRulesFileSchema, baseRules],
        civ: [civRulesFileSchema, englishRules],
    } as const

    it.each(Object.entries(files))('accepts the shipped %s file', (_name, [schema, file]) => {
        const result = schema.safeParse(file)
        expect(result.success ? [] : result.error.issues).toEqual([])
    })

    it('uses only allowed cost keys on every entry', () => {
        expect(unknownCostKeys(englishSnapshot)).toEqual([])
    })

    const hallRow = (f: any) => f.units.find((e: any) => e.id === 'longbowman-2').productionVariations[0]
    type Defect = [string, keyof typeof files, (file: any) => void]
    const defects: Defect[] = [
        ['a 39-hex commit', 'snapshot', (f) => (f.source.commit = f.source.commit.slice(1))],
        ['a patchSource not starting http', 'snapshot', (f) => (f.source.patchSource = 'ftp://patch')],
        ['an empty hand-value source', 'base', (f) => (f.walkSeconds.source = '')],
        ['a hand value without unverified', 'base', (f) => delete f.maxPopCap.unverified],
        ['a string value where a number is required', 'base', (f) => (f.gatherNodes.sheep.rate.value = '1')],
        ['a missing gather node', 'base', (f) => delete f.gatherNodes.stone],
        ['an overlay effect without grantedBy', 'civ', (f) => delete f.effects[0].grantedBy],
        ['a snapshot entry of type hero', 'snapshot', (f) => (f.units[0].type = 'hero')],
        ['an overlay effect with an empty source', 'civ', (f) => (f.effects[0].source = '')],
        ['an extra oliveoil cost key', 'snapshot', (f) => (f.units[0].costs.oliveoil = 10)],
        ['an entry missing total', 'snapshot', (f) => delete f.units[0].costs.total],
        ['an extra oliveoil cost key in a production variation', 'snapshot', (f) => (hallRow(f).costs.oliveoil = 10)],
        ['a string cost in a production variation', 'snapshot', (f) => (hallRow(f).costs.food = '36')],
        ['a production variation without a venue', 'snapshot', (f) => delete hallRow(f).venue],
    ]

    it.each(defects)('rejects %s', (_name, file, mutate) => {
        const [schema, shipped] = files[file]
        const broken = structuredClone(shipped)
        mutate(broken)
        expect(schema.safeParse(broken).success).toBe(false)
    })
})

describe('snapshot', () => {
    it('holds only English entries, each id unique', () => {
        const entries = KINDS.flatMap((kind) => englishSnapshot[kind] as { id: string; civs: string[] }[])
        expect(entries.filter((e) => !e.civs.includes('en'))).toEqual([])
        expect(new Set(entries.map((e) => e.id)).size).toBe(entries.length)
        expect(data.byId.size).toBe(entries.length)
    })
})

describe('hand-entered values', () => {
    const found = [...handValues(data.base, 'base'), ...handValues(data.civData, 'english')]
    const ownerObserved = ['base.gatherNodes.sheep.capacity', 'base.gatherNodes.deer.capacity', 'base.gatherNodes.boar.capacity']
    const pageConfirmed = {
        'english.startingState.units': 'Scout (Age of Empires IV)',
        'english.startingState.buildings': 'Capital Town Center',
        'english.supply.capital-town-center': 'Capital Town Center',
        'english.supply.town-center': 'Town Center (Age of Empires IV)',
        'english.supply.house': 'House (Age of Empires IV)',
        'english.supply.kings-palace': "King's Palace",
    }
    const verified = new Set([...ownerObserved, ...Object.keys(pageConfirmed)])

    it('finds every value in both rules files', () => {
        expect(handValues(data.base, 'base').length).toBeGreaterThanOrEqual(50)
        expect(handValues(data.civData, 'english').length).toBeGreaterThanOrEqual(27)
        expect(found.length).toBeGreaterThanOrEqual(77)
    })

    it('marks only the owner-observed carry capacities and the six page-confirmed English values as verified', () => {
        for (const { path, value } of found) {
            expect(value.unverified, path).toBe(!verified.has(path))
        }
        for (const path of ownerObserved) {
            expect(found.find((f) => f.path === path)?.value.source).toBe('owner, in-game observation 2026-10-30')
        }
    })

    it('cites the page title and a read date after 2026-10-30 for each page-confirmed English value', () => {
        for (const [path, title] of Object.entries(pageConfirmed)) {
            const source = found.find((f) => f.path === path)?.value.source as string
            expect(source, path).toContain(`"${title}"`)
            const date = /read (\d{4}-\d{2}-\d{2})/.exec(source)?.[1]
            expect(date, path).toBeDefined()
            expect(date! > '2026-10-30', path).toBe(true)
        }
    })
})

describe('node amounts', () => {
    const owner = 'owner-supplied starting total (2026-11-01)'
    const shipped = {
        sheep: [3000, `${owner}: 15 sheep x 200 food`],
        berry: [1500, owner],
        deer: [2450, 'owner-supplied starting total (2026-11-04): deer pack, 2450 food'],
        boar: [2000, owner],
        gold: [4000, 'owner-supplied amount per gold deposit (2026-11-01)'],
        stone: [1200, owner],
    }

    it('ship on exactly the finite nodes', () => {
        expect(GATHER_NODES.filter((node) => data.base.gatherNodes[node].amount !== undefined)).toEqual([...FINITE_GATHER_NODES])
    })

    it.each(Object.entries(shipped))('%s ships its owner-supplied amount, unverified', (node, [value, source]) => {
        expect(data.base.gatherNodes[node as GatherNodeId].amount).toEqual({ value, source, unverified: true })
    })
})

describe('rules references', () => {
    it('drop-offs are resource drop-off buildings', () => {
        for (const node of GATHER_NODES) {
            for (const baseId of data.base.gatherNodes[node].dropOffs) {
                const entry = data.byBaseId.get(baseId)?.[0]
                expect(entry?.type, `${node} -> ${baseId}`).toBe('building')
                expect(entry?.classes).toContain('resource_drop_off')
            }
        }
    })

    it('supply rows and starting buildings name buildings, and every starting building supplies', () => {
        for (const baseId of data.supply.keys()) {
            expect(data.byBaseId.get(baseId)?.[0].type, baseId).toBe('building')
        }
        for (const baseId of data.civData.startingState.buildings.value) {
            expect(resolves(baseId), baseId).toBe(true)
            expect(data.supply.has(baseId), baseId).toBe(true)
        }
    })

    it('starting units are a single scout that resolves to a unit', () => {
        const units = data.civData.startingState.units.value
        expect(units).toEqual({ scout: 1 })
        for (const baseId of Object.keys(units)) {
            expect(data.byBaseId.get(baseId)?.[0].type, baseId).toBe('unit')
        }
    })

    it('overlay rows use supported properties and resolvable buildings and techs', () => {
        for (const row of data.civData.effects) {
            expect(SUPPORTED_EFFECT_PROPERTIES.has(row.property), row.property).toBe(true)
            if (row.grantedBy !== 'civ') {
                expect(resolves(row.grantedBy), row.grantedBy).toBe(true)
            }
            for (const baseId of [row.condition?.nearBuilding, row.condition?.producer].filter(Boolean)) {
                expect(data.byBaseId.get(baseId!)?.[0].type, baseId).toBe('building')
            }
        }
    })

    it('every upgrade has a target unit with an entry at the upgrade age', () => {
        const upgrades = englishSnapshot.upgrades as unknown as SnapshotEntry[]
        expect([...data.upgradeTargets.keys()].sort()).toEqual(upgrades.map((u) => u.baseId).sort())
        for (const [upgradeId, target] of data.upgradeTargets) {
            const upgrade = data.byBaseId.get(upgradeId)?.[0]
            expect(upgrade?.type, upgradeId).toBe('upgrade')
            const tiers = data.byBaseId.get(target.value) ?? []
            expect(tiers.some((t) => t.type === 'unit' && t.age === upgrade!.age), `${upgradeId} -> ${target.value}`).toBe(true)
        }
    })
})

describe('loadGameData', () => {
    it('indexes entries by id and by baseId in ascending age', () => {
        expect(data.byId.get('wheelbarrow-1')?.baseId).toBe('wheelbarrow')
        expect(data.byBaseId.get('villager')?.[0].id).toBe('villager-1')
        const ages = data.byBaseId.get('man-at-arms')!.map((e) => e.age)
        expect(ages.length).toBeGreaterThan(1)
        expect(ages).toEqual([...ages].sort((a, b) => a - b))
    })

    it('returns the same instance on every call', () => {
        expect(loadGameData('english')).toBe(data)
    })

    it('freezes the shared data so a write throws', () => {
        expect(() => {
            data.civData.startingState.age.value = 2
        }).toThrow(TypeError)
        expect(() => (data.byBaseId.get('man-at-arms') as SnapshotEntry[]).push(data.byId.get('villager-1')!)).toThrow(TypeError)
        expect(() => {
            data.byId.get('villager-1')!.costs.food = 0
        }).toThrow(TypeError)
        expect(() => {
            data.base.gatherNodes.wood.rate.value = 1
        }).toThrow(TypeError)
        const writable = data as { base: BaseRules }
        expect(() => {
            writable.base = structuredClone(baseRules) as unknown as BaseRules
        }).toThrow(TypeError)
        expect(loadGameData('english').base.walkSeconds.value).toBe(5)
    })

    it('finds nothing for prototype names', () => {
        expect(data.byId.get('constructor')).toBeUndefined()
        expect(data.byBaseId.get('__proto__')).toBeUndefined()
        expect(data.supply.get('constructor')).toBeUndefined()
    })

    it('throws for a civ with no data', () => {
        expect(() => loadGameData('x' as CivId)).toThrow(Error)
        expect(() => loadGameData('constructor' as CivId)).toThrow(Error)
    })
})

describe('buildGameData', () => {
    it('rejects a duplicate id across kinds', () => {
        const { snapshot, base, civData } = freshInputs()
        snapshot.upgrades.push({ ...snapshot.technologies[0] })
        expect(() => buildGameData('english', snapshot, base, civData)).toThrow(snapshot.technologies[0].id)
    })

    it('orders each baseId by ascending age whatever the input order', () => {
        const { snapshot, base, civData } = freshInputs()
        const isManAtArms = (e: SnapshotEntry) => e.baseId === 'man-at-arms'
        const reversed = snapshot.units.filter(isManAtArms).reverse()
        snapshot.units = [...snapshot.units.filter((e) => !isManAtArms(e)), ...reversed]
        expect(reversed.map((e) => e.age)).not.toEqual([...reversed.map((e) => e.age)].sort((a, b) => a - b))
        const ages = buildGameData('english', snapshot, base, civData).byBaseId.get('man-at-arms')!.map((e) => e.age)
        expect(ages).toEqual([...ages].sort((a, b) => a - b))
    })

    it('rejects a starting unit that is not in the snapshot', () => {
        const { snapshot, base, civData } = freshInputs()
        civData.startingState.units.value = { scoutx: 1 }
        expect(() => buildGameData('english', snapshot, base, civData)).toThrow('scoutx')
    })

    it('rejects a starting unit that names a building', () => {
        const { snapshot, base, civData } = freshInputs()
        civData.startingState.units.value = { house: 1 }
        expect(() => buildGameData('english', snapshot, base, civData)).toThrow('house')
    })

    it('builds supply and upgrade-target maps from the civ file', () => {
        const { snapshot, base, civData } = freshInputs()
        const built = buildGameData('english', snapshot, base, civData)
        expect(built.supply.get('house')?.value).toBe(civData.supply.house.value)
        expect(built.upgradeTargets.get('veteran-longbowmen')?.value).toBe('longbowman')
    })
})
