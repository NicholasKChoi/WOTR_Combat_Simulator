import { describe, expect, it } from 'vitest'
import { CIV_CODES, unknownCostKeys } from '../../data/aoe4-build-order/snapshot-source.mjs'
import abbasidSnapshot from '../../data/aoe4-build-order/aoe4world/abbasid.json'
import { snapshotFileSchema } from './data-schema'
import { CIV_IDS } from './model'

const KINDS = ['units', 'buildings', 'technologies', 'upgrades'] as const
type Entry = { id: string; civs: string[] }

describe('civ codes', () => {
    it('has one upstream code per civ id', () => {
        expect(Object.keys(CIV_CODES).sort()).toEqual([...CIV_IDS].sort())
    })
})

describe('abbasid snapshot file', () => {
    it('passes the snapshot schema and uses only allowed cost keys', () => {
        const result = snapshotFileSchema.safeParse(abbasidSnapshot)
        expect(result.success ? [] : result.error.issues).toEqual([])
        expect(unknownCostKeys(abbasidSnapshot)).toEqual([])
    })

    it('holds only Abbasid entries with unique ids, and at least one entry of each kind', () => {
        const entries = KINDS.flatMap((kind) => abbasidSnapshot[kind] as Entry[])
        expect(entries.filter((e) => !e.civs.includes('ab'))).toEqual([])
        expect(new Set(entries.map((e) => e.id)).size).toBe(entries.length)
        for (const kind of KINDS) {
            expect(abbasidSnapshot[kind].length, kind).toBeGreaterThan(0)
        }
    })
})
