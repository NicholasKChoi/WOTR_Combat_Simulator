import { describe, expect, it } from 'vitest'
import { MY_BUILDS_BACKUP_KEY, MY_BUILDS_STORAGE_KEY, readMyBuilds, upsertMyBuild } from './my-builds-storage'
import { MY_SETS_BACKUP_KEY, MY_SETS_MAX, MY_SETS_STORAGE_KEY, readMySets, upsertMySet, type MySetEntry } from './my-sets-storage'
import { fakeStorage, recorded, throwingStorage, writesOf } from './storage-test-helpers'

const setId = (n: number): string => `${n}`.padStart(22, 's')
const AT = '2026-11-10T10:00:00Z'

function setEntry(n: number, updatedAt: string, extra: Partial<MySetEntry> = {}): MySetEntry {
    return { id: setId(n), name: `Set ${n}`, editSecret: 'T'.repeat(43), revision: 1, updatedAt, ...extra }
}

const storedSets = (sets: unknown[]): string => JSON.stringify({ version: 1, sets })
const idsOf = (sets: readonly MySetEntry[]): string[] => sets.map((set) => set.id)
const readFrom = (raw: string): MySetEntry[] => readMySets(fakeStorage({ [MY_SETS_STORAGE_KEY]: raw }))

const unreadableValues: [string, string][] = [
    ['non-JSON text', '{nope'],
    ['version 2', JSON.stringify({ version: 2, sets: [setEntry(1, AT)] })],
    ['a missing sets list', '{"version":1}'],
    ['a builds list in place of sets', JSON.stringify({ version: 1, builds: [setEntry(1, AT)] })],
]
const withInvalidElement = storedSets([setEntry(1, AT), setEntry(2, AT, { revision: 0 })])

describe('readMySets', () => {
    it('reads valid elements newest first by parsed instant, not by text', () => {
        const earlier = setEntry(1, '2026-11-10T18:00:00Z')
        const later = setEntry(2, '2026-11-10T18:00:00.500Z')
        expect(idsOf(readFrom(storedSets([earlier, later])))).toEqual([setId(2), setId(1)])
    })

    it('keeps the later updatedAt for a duplicate id in either stored order', () => {
        const old = setEntry(1, '2026-11-10T10:00:00Z', { revision: 1 })
        const fresh = setEntry(1, '2026-11-10T12:00:00Z', { revision: 2 })
        expect(readFrom(storedSets([fresh, old]))).toEqual([fresh])
        expect(readFrom(storedSets([old, fresh]))).toEqual([fresh])
    })

    it('keeps the earlier stored element for a duplicate id with equal updatedAt', () => {
        const first = setEntry(1, AT, { revision: 1 })
        expect(readFrom(storedSets([first, setEntry(1, AT, { revision: 2 })]))).toEqual([first])
    })

    it('drops only the invalid elements', () => {
        const good = setEntry(1, AT)
        const invalid = [
            setEntry(2, AT, { revision: 0 }),
            setEntry(3, AT, { editSecret: 'T'.repeat(42) }),
            setEntry(4, AT, { id: 's'.repeat(21) }),
            setEntry(5, AT, { name: '' }),
            setEntry(6, AT, { name: 'n'.repeat(101) }),
            setEntry(7, AT, { updatedAt: 'yesterday' }),
            null,
        ]
        expect(readFrom(storedSets([invalid[0], good, ...invalid.slice(1)]))).toEqual([good])
    })

    it.each(unreadableValues)('returns [] and writes nothing for %s', (_label, raw) => {
        const { storage, calls } = recorded({ [MY_SETS_STORAGE_KEY]: raw })
        expect(readMySets(storage)).toEqual([])
        expect(writesOf(calls)).toEqual([])
    })

    it('returns [] for a throwing storage', () => {
        expect(readMySets(throwingStorage)).toEqual([])
    })
})

describe('upsertMySet', () => {
    it('puts the newest entry first, replaces an entry of the same id and persists version and sets', () => {
        const storage = fakeStorage({ [MY_SETS_STORAGE_KEY]: storedSets([setEntry(1, '2026-11-10T10:00:00Z'), setEntry(2, '2026-11-10T09:00:00Z')]) })
        const next = setEntry(2, '2026-11-10T11:00:00Z', { revision: 2 })
        const result = upsertMySet(storage, next)
        expect(result).toEqual({ sets: [next, setEntry(1, '2026-11-10T10:00:00Z')], persisted: true })
        expect(JSON.parse(storage.getItem(MY_SETS_STORAGE_KEY) ?? 'null')).toEqual({ version: 1, sets: result.sets })
    })

    it('keeps the newest MY_SETS_MAX and drops the oldest, never the new entry', () => {
        const base = Date.parse('2026-11-10T00:00:00Z')
        const at = (n: number): string => new Date(base + n * 1000).toISOString()
        const full = Array.from({ length: MY_SETS_MAX }, (_, n) => setEntry(n + 1, at(n)))
        const storage = fakeStorage({ [MY_SETS_STORAGE_KEY]: storedSets(full) })
        const added = setEntry(99, at(MY_SETS_MAX))
        const { sets } = upsertMySet(storage, added)
        expect(sets).toHaveLength(MY_SETS_MAX)
        expect(sets[0]).toEqual(added)
        expect(idsOf(sets)).not.toContain(setId(1))
        expect(readMySets(storage)).toEqual(sets)
    })

    it('reports persisted false and still returns the entry when setItem throws', () => {
        const one = setEntry(1, AT)
        const storage = Object.assign(fakeStorage(), { setItem: throwingStorage.setItem })
        expect(upsertMySet(storage, one)).toEqual({ sets: [one], persisted: false })
    })

    it.each([...unreadableValues, ['an invalid element', withInvalidElement]])('backs up %s once, then writes the list', (_label, raw) => {
        const { storage, calls } = recorded({ [MY_SETS_STORAGE_KEY]: raw })
        const result = upsertMySet(storage, setEntry(5, AT))
        expect(result.persisted).toBe(true)
        expect(storage.getItem(MY_SETS_BACKUP_KEY)).toBe(raw)
        expect(writesOf(calls)).toEqual([`set:${MY_SETS_BACKUP_KEY}`, `set:${MY_SETS_STORAGE_KEY}`])
        upsertMySet(storage, setEntry(6, AT))
        expect(storage.getItem(MY_SETS_BACKUP_KEY)).toBe(raw)
    })

    it.each([
        ['missing', {}],
        ['intact', { [MY_SETS_STORAGE_KEY]: storedSets([setEntry(1, AT)]) }],
    ])('touches no backup key over a %s value', (_label, seed) => {
        const { storage, calls } = recorded(seed)
        expect(upsertMySet(storage, setEntry(5, AT)).persisted).toBe(true)
        expect(calls.filter((call) => call.endsWith(MY_SETS_BACKUP_KEY))).toEqual([])
    })

    it('keeps an existing backup when a later unreadable value is replaced', () => {
        const { storage } = recorded({ [MY_SETS_STORAGE_KEY]: '{nope', [MY_SETS_BACKUP_KEY]: 'first' })
        expect(upsertMySet(storage, setEntry(5, AT)).persisted).toBe(true)
        expect(storage.getItem(MY_SETS_BACKUP_KEY)).toBe('first')
    })

    it('overwrites nothing and reports persisted false when the backup write throws', () => {
        const { storage, calls } = recorded({ [MY_SETS_STORAGE_KEY]: '{nope' })
        const setItem = storage.setItem
        storage.setItem = (key, value) => (key === MY_SETS_BACKUP_KEY ? throwingStorage.setItem(key, value) : setItem(key, value))
        const added = setEntry(5, AT)
        expect(upsertMySet(storage, added)).toEqual({ sets: [added], persisted: false })
        expect(storage.getItem(MY_SETS_STORAGE_KEY)).toBe('{nope')
        expect(calls).not.toContain(`set:${MY_SETS_STORAGE_KEY}`)
    })
})

describe('My sets beside My builds', () => {
    const buildEntry = { id: 'b'.repeat(22), name: 'Build', editSecret: 'B'.repeat(43), revision: 1, updatedAt: AT }
    const buildsRaw = JSON.stringify({ version: 1, builds: [buildEntry] })

    it('reads each list from its own key', () => {
        const storage = fakeStorage({ [MY_BUILDS_STORAGE_KEY]: buildsRaw, [MY_SETS_STORAGE_KEY]: storedSets([setEntry(1, AT)]) })
        expect(idsOf(readMySets(storage))).toEqual([setId(1)])
        expect(readMyBuilds(storage)).toEqual([buildEntry])
    })

    it('upserting one list leaves the other list and its backup alone', () => {
        const storage = fakeStorage({ [MY_BUILDS_STORAGE_KEY]: '{bad builds', [MY_SETS_STORAGE_KEY]: '{bad sets' })
        upsertMySet(storage, setEntry(1, AT))
        expect(storage.getItem(MY_BUILDS_STORAGE_KEY)).toBe('{bad builds')
        expect(storage.getItem(MY_BUILDS_BACKUP_KEY)).toBeNull()
        expect(storage.getItem(MY_SETS_BACKUP_KEY)).toBe('{bad sets')

        const setsAfterSetUpsert = storage.getItem(MY_SETS_STORAGE_KEY)
        upsertMyBuild(storage, buildEntry)
        expect(storage.getItem(MY_SETS_STORAGE_KEY)).toBe(setsAfterSetUpsert)
        expect(storage.getItem(MY_SETS_BACKUP_KEY)).toBe('{bad sets')
        expect(storage.getItem(MY_BUILDS_BACKUP_KEY)).toBe('{bad builds')
    })
})
