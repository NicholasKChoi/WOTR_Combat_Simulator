import { describe, expect, it } from 'vitest'
import { listBuilds } from './builds'
import type { SnapshotEntry } from './data'
import { modifiedValue, SUPPORTED_EFFECT_PROPERTIES } from './effects'
import { isLandmark } from './landmarks'
import { researchMarkerKind } from './markers'
import { simulateBuildOrder } from './simulate'
import { editGameData, effectStateOf, ENGLISH, inputsFor, researchedOf } from './test-helpers'

// What the current snapshot's refresh changed in a field a reader consumes, with the values before it.
// A refresh replaces this list with its own changes.
const CLASS_CHANGES = [
    { id: 'monk-3', removed: ['land_military', 'find_non_siege_land_military'], added: [] },
    { id: 'arrowslits-2', removed: [], added: ['scar_rogue_exclude'] },
] as const

// Fields no engine code reads; stripping them must leave every result unchanged.
const UNREAD_FIELDS = ['productionVariations', 'weapons', 'description']

const AGES = [1, 2, 3, 4]

function entry(id: string): SnapshotEntry {
    const found = ENGLISH.byId.get(id)
    if (!found) {
        throw new Error(`no snapshot entry ${id}`)
    }
    return found
}

// Every English technology effect and every overlay row is granted, with full coverage for nearBuilding rows.
function everyEffectActiveAt(age: number) {
    const overlay = ENGLISH.civData.effects
    const techs = [...ENGLISH.byId.values()].filter((e) => e.type === 'technology')
    const grantedBy = overlay.map((row) => row.grantedBy).filter((g) => g !== 'civ')
    const nearBuildings = overlay.flatMap((row) => row.condition?.nearBuilding ?? [])
    const { researched } = researchedOf([...techs.map((e) => e.baseId), ...grantedBy])
    return effectStateOf({
        age,
        researched,
        researchedIds: new Set(techs.map((e) => e.id)),
        buildings: new Map([...grantedBy, ...nearBuildings].map((b) => [b, 1])),
        coverage: Object.fromEntries(nearBuildings.map((b) => [b, 1])),
    })
}

// Every value the class readers give for an entry: its marker kind, landmark flag and each modeled property.
function classReadings(target: SnapshotEntry) {
    const producers = target.producedBy.length > 0 ? target.producedBy : [undefined]
    const modified = AGES.flatMap((age) => {
        const state = everyEffectActiveAt(age)
        return producers.flatMap((producer) =>
            [...SUPPORTED_EFFECT_PROPERTIES].map((property) => ({
                age,
                producer,
                property,
                value: modifiedValue(10, property, { baseId: target.baseId, classes: target.classes, producer }, state),
            })),
        )
    })
    return { markerKind: researchMarkerKind(target), landmark: isLandmark(target), modified }
}

describe('the snapshot refresh', () => {
    it.each(CLASS_CHANGES)('$id: its class change moves no class reader', ({ id, removed, added }) => {
        const shipped = entry(id)
        expect(removed.filter((c) => shipped.classes.includes(c))).toEqual([])
        expect(added.filter((c) => !shipped.classes.includes(c))).toEqual([])
        const reverted = { ...shipped, classes: [...shipped.classes.filter((c) => !(added as readonly string[]).includes(c)), ...removed] }
        expect(classReadings(reverted)).toEqual(classReadings(shipped))
    })

    it('moves no prebuilt build result through the fields no reader consumes', () => {
        const variations = (entry('longbowman-2') as unknown as { productionVariations: { venue: string; costs: { food: number; wood: number } }[] })
            .productionVariations
        expect(variations.find((v) => v.venue === 'council-hall')?.costs).toMatchObject({ food: 36, wood: 45 })
        const stripped = editGameData((parts) => {
            for (const e of [...parts.snapshot.units, ...parts.snapshot.buildings, ...parts.snapshot.technologies, ...parts.snapshot.upgrades]) {
                UNREAD_FIELDS.forEach((field) => delete (e as unknown as Record<string, unknown>)[field])
            }
        })
        expect(Object.keys(stripped.byId.get('longbowman-2')!)).not.toContain('productionVariations')
        const builds = listBuilds()
        expect(builds.length).toBeGreaterThan(0)
        for (const build of builds) {
            expect(simulateBuildOrder(build, stripped, inputsFor(stripped)), build.name).toEqual(simulateBuildOrder(build, ENGLISH, inputsFor(ENGLISH)))
        }
    })
})
