import { describe, expect, it } from 'vitest'
import {
    OPENED_SETS_BACKUP_KEY,
    OPENED_SETS_MAX,
    OPENED_SETS_STORAGE_KEY,
    readOpenedSets,
    removeOpenedSet,
    upsertOpenedSet,
    type OpenedSetEntry,
} from './opened-sets-storage'
import { fakeStorage, recorded, throwingStorage, writesOf } from './storage-test-helpers'

const setId = (n: number): string => `${n}`.padStart(22, 's')
const AT = '2026-11-10T10:00:00Z'

function opened(n: number, openedAt: string, extra: Partial<OpenedSetEntry> = {}): OpenedSetEntry {
    return { id: setId(n), name: `Set ${n}`, openedAt, ...extra }
}

const storedSets = (sets: unknown[]): string => JSON.stringify({ version: 1, sets })
const idsOf = (sets: readonly OpenedSetEntry[]): string[] => sets.map((set) => set.id)
const readFrom = (raw: string): OpenedSetEntry[] => readOpenedSets(fakeStorage({ [OPENED_SETS_STORAGE_KEY]: raw }))

const unreadableValues: [string, string][] = [
    ['non-JSON text', '{nope'],
    ['version 2', JSON.stringify({ version: 2, sets: [opened(1, AT)] })],
    ['a missing sets list', '{"version":1}'],
]
function failBackupWrites(storage: Storage): void {
    const setItem = storage.setItem
    storage.setItem = (key, value) => (key === OPENED_SETS_BACKUP_KEY ? throwingStorage.setItem(key, value) : setItem(key, value))
}

const withInvalidElement = storedSets([opened(1, AT), opened(2, AT, { name: '' })])

describe('readOpenedSets', () => {
    it('reads valid elements newest first by parsed openedAt instant, not by text', () => {
        const earlier = opened(1, '2026-11-10T18:00:00Z')
        const later = opened(2, '2026-11-10T18:00:00.500Z')
        expect(idsOf(readFrom(storedSets([earlier, later])))).toEqual([setId(2), setId(1)])
    })

    it('keeps one entry for a duplicate id, the later openedAt, in either stored order', () => {
        const old = opened(1, '2026-11-10T10:00:00Z', { name: 'Old' })
        const fresh = opened(1, '2026-11-10T12:00:00Z', { name: 'Fresh' })
        expect(readFrom(storedSets([fresh, old]))).toEqual([fresh])
        expect(readFrom(storedSets([old, fresh]))).toEqual([fresh])
    })

    it('drops only the invalid elements', () => {
        const good = opened(1, AT)
        const invalid = [
            opened(2, AT, { id: 's'.repeat(21) }),
            opened(3, AT, { name: '' }),
            opened(4, AT, { name: 'n'.repeat(101) }),
            opened(5, AT, { openedAt: 'yesterday' }),
            null,
        ]
        expect(readFrom(storedSets([invalid[0], good, ...invalid.slice(1)]))).toEqual([good])
    })

    it.each(unreadableValues)('returns [] and writes nothing for %s', (_label, raw) => {
        const { storage, calls } = recorded({ [OPENED_SETS_STORAGE_KEY]: raw })
        expect(readOpenedSets(storage)).toEqual([])
        expect(writesOf(calls)).toEqual([])
    })

    it('returns [] for a throwing storage', () => {
        expect(readOpenedSets(throwingStorage)).toEqual([])
    })
})

describe('upsertOpenedSet', () => {
    it('moves an existing id to the front with the new name and openedAt, and persists version and sets', () => {
        const storage = fakeStorage({ [OPENED_SETS_STORAGE_KEY]: storedSets([opened(1, '2026-11-10T10:00:00Z'), opened(2, '2026-11-10T09:00:00Z')]) })
        const next = opened(2, '2026-11-10T11:00:00Z', { name: 'Renamed' })
        const result = upsertOpenedSet(storage, next)
        expect(result).toEqual({ sets: [next, opened(1, '2026-11-10T10:00:00Z')], persisted: true })
        expect(JSON.parse(storage.getItem(OPENED_SETS_STORAGE_KEY) ?? 'null')).toEqual({ version: 1, sets: result.sets })
    })

    it('keeps the newest OPENED_SETS_MAX and drops the oldest when a 51st id arrives', () => {
        const base = Date.parse('2026-11-10T00:00:00Z')
        const at = (n: number): string => new Date(base + n * 1000).toISOString()
        const full = Array.from({ length: OPENED_SETS_MAX }, (_, n) => opened(n + 1, at(n)))
        expect(full).toHaveLength(50)
        const storage = fakeStorage({ [OPENED_SETS_STORAGE_KEY]: storedSets(full) })
        const added = opened(99, at(OPENED_SETS_MAX))
        const { sets } = upsertOpenedSet(storage, added)
        expect(sets).toHaveLength(OPENED_SETS_MAX)
        expect(sets[0]).toEqual(added)
        expect(idsOf(sets)).not.toContain(setId(1))
        expect(readOpenedSets(storage)).toEqual(sets)
    })

    it.each([...unreadableValues, ['an invalid element', withInvalidElement]])('backs up %s verbatim once, then writes the list', (_label, raw) => {
        const { storage, calls } = recorded({ [OPENED_SETS_STORAGE_KEY]: raw })
        expect(upsertOpenedSet(storage, opened(5, AT)).persisted).toBe(true)
        expect(storage.getItem(OPENED_SETS_BACKUP_KEY)).toBe(raw)
        expect(writesOf(calls)).toEqual([`set:${OPENED_SETS_BACKUP_KEY}`, `set:${OPENED_SETS_STORAGE_KEY}`])
        upsertOpenedSet(storage, opened(6, AT))
        expect(storage.getItem(OPENED_SETS_BACKUP_KEY)).toBe(raw)
    })

    it('keeps an existing backup when a later unreadable value is replaced', () => {
        const { storage } = recorded({ [OPENED_SETS_STORAGE_KEY]: '{nope', [OPENED_SETS_BACKUP_KEY]: 'first' })
        expect(upsertOpenedSet(storage, opened(5, AT)).persisted).toBe(true)
        expect(storage.getItem(OPENED_SETS_BACKUP_KEY)).toBe('first')
    })

    it('overwrites nothing and reports persisted false when the backup write throws', () => {
        const { storage, calls } = recorded({ [OPENED_SETS_STORAGE_KEY]: '{nope' })
        failBackupWrites(storage)
        const added = opened(5, AT)
        expect(upsertOpenedSet(storage, added)).toEqual({ sets: [added], persisted: false })
        expect(storage.getItem(OPENED_SETS_STORAGE_KEY)).toBe('{nope')
        expect(calls).not.toContain(`set:${OPENED_SETS_STORAGE_KEY}`)
    })

    it('reports persisted false when the list write throws', () => {
        const one = opened(1, AT)
        const storage = Object.assign(fakeStorage(), { setItem: throwingStorage.setItem })
        expect(upsertOpenedSet(storage, one)).toEqual({ sets: [one], persisted: false })
    })

    it('does not throw on a storage that throws on every call', () => {
        const one = opened(1, AT)
        expect(upsertOpenedSet(throwingStorage, one)).toEqual({ sets: [one], persisted: false })
    })
})

describe('removeOpenedSet', () => {
    const three = storedSets([opened(1, '2026-11-10T12:00:00Z'), opened(2, '2026-11-10T11:00:00Z'), opened(3, '2026-11-10T10:00:00Z')])

    it('removes only the named id, keeps the others in order and persists the rest', () => {
        const storage = fakeStorage({ [OPENED_SETS_STORAGE_KEY]: three })
        const result = removeOpenedSet(storage, setId(2))
        expect(result.persisted).toBe(true)
        expect(idsOf(result.sets)).toEqual([setId(1), setId(3)])
        expect(idsOf(readOpenedSets(storage))).toEqual([setId(1), setId(3)])
    })

    it('leaves every stored entry in place for an id that is not stored', () => {
        const storage = fakeStorage({ [OPENED_SETS_STORAGE_KEY]: three })
        const result = removeOpenedSet(storage, setId(9))
        expect(result.persisted).toBe(true)
        expect(idsOf(result.sets)).toEqual([setId(1), setId(2), setId(3)])
        expect(idsOf(readOpenedSets(storage))).toEqual([setId(1), setId(2), setId(3)])
    })

    it('writes nothing when no list is stored', () => {
        const { storage, calls } = recorded()
        expect(removeOpenedSet(storage, setId(1))).toEqual({ sets: [], persisted: true })
        expect(writesOf(calls)).toEqual([])
    })

    it.each([...unreadableValues, ['an invalid element', withInvalidElement]])('backs up %s verbatim, then writes the list', (_label, raw) => {
        const { storage, calls } = recorded({ [OPENED_SETS_STORAGE_KEY]: raw })
        expect(removeOpenedSet(storage, setId(1)).persisted).toBe(true)
        expect(storage.getItem(OPENED_SETS_BACKUP_KEY)).toBe(raw)
        expect(writesOf(calls)).toEqual([`set:${OPENED_SETS_BACKUP_KEY}`, `set:${OPENED_SETS_STORAGE_KEY}`])
    })

    it('keeps an existing backup when an unreadable value is replaced', () => {
        const { storage } = recorded({ [OPENED_SETS_STORAGE_KEY]: '{nope', [OPENED_SETS_BACKUP_KEY]: 'first' })
        expect(removeOpenedSet(storage, setId(1)).persisted).toBe(true)
        expect(storage.getItem(OPENED_SETS_BACKUP_KEY)).toBe('first')
    })

    it('overwrites nothing and reports persisted false when the backup write throws', () => {
        const { storage, calls } = recorded({ [OPENED_SETS_STORAGE_KEY]: '{nope' })
        failBackupWrites(storage)
        expect(removeOpenedSet(storage, setId(1)).persisted).toBe(false)
        expect(storage.getItem(OPENED_SETS_STORAGE_KEY)).toBe('{nope')
        expect(calls).not.toContain(`set:${OPENED_SETS_STORAGE_KEY}`)
    })

    it('reports persisted false when the list write throws', () => {
        const storage = Object.assign(fakeStorage({ [OPENED_SETS_STORAGE_KEY]: three }), { setItem: throwingStorage.setItem })
        expect(removeOpenedSet(storage, setId(2)).persisted).toBe(false)
    })

    it('does not throw on a storage that throws on every call', () => {
        expect(removeOpenedSet(throwingStorage, setId(1))).toEqual({ sets: [], persisted: false })
    })
})
