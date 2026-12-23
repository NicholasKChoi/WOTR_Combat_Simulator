import { afterEach, describe, expect, it, vi } from 'vitest'
import {
    BUILD_SET_LIST_CACHE_MS,
    BUILD_SET_LIST_MAX_SCANNED,
    BUILD_SET_LIST_PAGE_SIZE,
    checkBuildSetListQuery,
    clearBuildSetListCache,
    listBuildSets,
    type BuildSetListQuery,
    type BuildSetSummary,
} from './build-set-list'
import { createMemoryBuildStore, type BuildStore, type MemoryBacking } from './build-store'
import { buildSetKey } from './build-sets'
import { listBuilds } from './builds'
import { namedBuildKey } from './named-builds'
import { withBroken } from './route-test-support'
import { ABBASID_DARK_AGE_ORDER } from './test-helpers'

const ENV = 'development'
const NOW = 1_000_000_000
const AT = '2026-12-01T10:00:00.000Z'
const HASH = 'h'.repeat(43)
const [ENGLISH_ORDER] = listBuilds()

afterEach(() => {
    vi.restoreAllMocks()
})

const quietErrors = () => vi.spyOn(console, 'error').mockImplementation(() => {})

// A 22-character id that sorts by n.
const idOf = (prefix: string, n: number) => `${prefix}${String(n).padStart(21, '0')}`
const setId = (n: number) => idOf('S', n)
const memberId = (n: number) => idOf('M', n)

function backedStore() {
    const backing: MemoryBacking = { builds: new Map(), counters: new Map() }
    return { backing, store: createMemoryBuildStore(ENV, backing) }
}

const storedSet = (name: string, members: string[], updatedAt = AT) => ({ version: 1, name, members, revision: 1, createdAt: AT, updatedAt, secretHash: HASH })

// A set needs a member, so the default is one the store does not hold.
async function addSet(store: BuildStore, id: string, name: string, members: string[] = [memberId(0)], updatedAt = AT, extra: object = {}) {
    await store.createSet(id, JSON.stringify({ ...storedSet(name, members, updatedAt), ...extra }))
}

async function addMember(store: BuildStore, id: string, name: string, order: object = ENGLISH_ORDER) {
    const record = { version: 1, buildOrder: { ...order, name }, durationSeconds: 600, revision: 1, createdAt: AT, updatedAt: AT, secretHash: HASH }
    await store.createNamed(id, JSON.stringify(record))
}

const list = (store: BuildStore, query: BuildSetListQuery = {}, nowMs = NOW) => listBuildSets(store, query, nowMs)
const ids = (sets: readonly BuildSetSummary[]) => sets.map((set) => set.id)

// Every page from the first, following nextCursor.
async function allPages(store: BuildStore, query: BuildSetListQuery = {}) {
    const pages: BuildSetSummary[][] = []
    let cursor: string | undefined
    do {
        const page = await list(store, { ...query, cursor })
        pages.push(page.sets)
        cursor = page.nextCursor ?? undefined
    } while (cursor !== undefined)
    return pages
}

describe('listBuildSets summaries', () => {
    it('answers an empty page for a store with no sets', async () => {
        expect(await list(createMemoryBuildStore())).toStrictEqual({ sets: [], nextCursor: null, truncated: false })
    })

    it('summarizes a set with its members in set order and their distinct civs in CIV_IDS order', async () => {
        const { store } = backedStore()
        await addMember(store, memberId(1), 'Abbasid one', ABBASID_DARK_AGE_ORDER)
        await addMember(store, memberId(2), 'English one')
        await addMember(store, memberId(3), 'Abbasid two', ABBASID_DARK_AGE_ORDER)
        await addSet(store, setId(1), 'Mixed', [memberId(1), memberId(2), memberId(3)])
        expect(await list(store)).toStrictEqual({
            sets: [{
                id: setId(1),
                name: 'Mixed',
                members: [
                    { id: memberId(1), name: 'Abbasid one', civ: 'abbasid' },
                    { id: memberId(2), name: 'English one', civ: 'english' },
                    { id: memberId(3), name: 'Abbasid two', civ: 'abbasid' },
                ],
                civs: ['english', 'abbasid'],
                updatedAt: AT,
            }],
            nextCursor: null,
            truncated: false,
        })
    })

    it('carries no secret hash, edit secret, revision or game patch anywhere in the body', async () => {
        const { store } = backedStore()
        await addMember(store, memberId(1), 'Member')
        await addSet(store, setId(1), 'Secret', [memberId(1)], AT, { editSecret: 'e'.repeat(43), dataPatch: '17.1.12388', revision: 4 })
        const body = JSON.stringify(await list(store))
        expect(body).toContain('Secret')
        for (const field of ['secretHash', 'editSecret', 'revision', 'dataPatch']) expect(body).not.toContain(field)
    })
})

describe('listBuildSets read failures', () => {
    const MEMBERS = [memberId(1), memberId(2)]

    // A set of two members, the first readable; the case breaks the second member or the whole set.
    async function withBroken2nd(arrange: (backing: MemoryBacking, store: BuildStore) => Promise<BuildStore | void>) {
        const { backing, store } = backedStore()
        await addMember(store, memberId(1), 'Kept')
        await addSet(store, setId(1), 'Survivor', [memberId(1)], '2026-12-01T09:00:00.000Z')
        await addSet(store, setId(2), 'Under test', MEMBERS)
        return (await arrange(backing, store)) ?? store
    }

    it.each([
        ['a set deleted between listSetIds and its read', async (_backing: MemoryBacking, store: BuildStore) => withBroken(store, {
            listSetIds: async () => {
                const listed = await store.listSetIds()
                await store.deleteSet(setId(2))
                return listed
            },
        })],
        ['a set whose stored text is not JSON', async (backing: MemoryBacking) => {
            backing.builds.set(buildSetKey(ENV, setId(2)), '{not json')
        }],
        ['a set that fails its schema', async (backing: MemoryBacking) => {
            backing.builds.set(buildSetKey(ENV, setId(2)), JSON.stringify({ ...storedSet('Bad', MEMBERS), members: [] }))
        }],
    ])('skips %s and lists the rest', async (_label, arrange) => {
        quietErrors()
        const store = await withBroken2nd(arrange)
        expect(ids((await list(store)).sets)).toStrictEqual([setId(1)])
    })

    it.each([
        ['absent', async () => {}],
        ['stored as text that is not JSON', async (backing: MemoryBacking) => {
            backing.builds.set(namedBuildKey(ENV, memberId(2)), 'nope{')
        }],
        ['failing its schema', async (backing: MemoryBacking) => {
            backing.builds.set(namedBuildKey(ENV, memberId(2)), JSON.stringify({ version: 1, buildOrder: { name: 'x' } }))
        }],
    ])('lists a member %s with a null name and civ, keeping the set', async (_label, arrange) => {
        quietErrors()
        const store = await withBroken2nd(async (backing) => {
            await arrange(backing)
        })
        const [first] = (await list(store)).sets
        expect(first).toMatchObject({ id: setId(2), civs: ['english'] })
        expect(first.members).toStrictEqual([{ id: memberId(1), name: 'Kept', civ: 'english' }, { id: memberId(2), name: null, civ: null }])
    })

    it.each([
        ['listSetIds', { listSetIds: () => Promise.reject(new Error('list down')) }],
        ['getSet', { getSet: () => Promise.reject(new Error('get down')) }],
        ['getNamed', { getNamed: () => Promise.reject(new Error('get down')) }],
    ] as [string, Partial<BuildStore>][])('rejects when %s throws, caching nothing, so the next list reads the store', async (_label, broken) => {
        const { store } = backedStore()
        await addMember(store, memberId(1), 'Member')
        await addSet(store, setId(1), 'Set', [memberId(1)])
        const failing = withBroken(store, broken)
        await expect(list(failing)).rejects.toThrow('down')
        Object.assign(failing, store)
        expect(ids((await list(failing)).sets)).toStrictEqual([setId(1)])
    })
})

describe('listBuildSets order and paging', () => {
    it('orders by updatedAt newest first, then by id, comparing times and not their text', async () => {
        const { store } = backedStore()
        await addSet(store, setId(4), 'Tie later id', undefined, '2026-12-02T00:00:00Z')
        await addSet(store, setId(1), 'Oldest', undefined, '2026-12-01T00:00:00Z')
        await addSet(store, setId(2), 'Tie earlier id', undefined, '2026-12-02T00:00:00.000Z')
        await addSet(store, setId(3), 'Half a second later', undefined, '2026-12-02T00:00:00.500Z')
        expect(ids((await list(store)).sets)).toStrictEqual([setId(3), setId(2), setId(4), setId(1)])
    })

    async function manySets(count: number, name: (n: number) => string = (n) => `Set ${n}`) {
        const { store } = backedStore()
        for (let n = 0; n < count; n += 1) await addSet(store, setId(n), name(n), undefined, new Date(Date.parse(AT) - n * 1000).toISOString())
        return store
    }

    it('pages by BUILD_SET_LIST_PAGE_SIZE and visits every set exactly once by following nextCursor', async () => {
        const count = 2 * BUILD_SET_LIST_PAGE_SIZE + 5
        const store = await manySets(count)
        const first = await list(store)
        expect(first.sets).toHaveLength(BUILD_SET_LIST_PAGE_SIZE)
        expect(first.nextCursor).toBe(String(BUILD_SET_LIST_PAGE_SIZE))
        const pages = await allPages(store)
        expect(pages.map((page) => page.length)).toStrictEqual([BUILD_SET_LIST_PAGE_SIZE, BUILD_SET_LIST_PAGE_SIZE, 5])
        expect(pages.flatMap(ids)).toStrictEqual(Array.from({ length: count }, (_, n) => setId(n)))
    })

    it.each([
        ['at the end', String(BUILD_SET_LIST_PAGE_SIZE + 3)],
        ['past the end', '999'],
    ])('answers a cursor %s with no sets and no next cursor', async (_label, cursor) => {
        const page = await list(await manySets(BUILD_SET_LIST_PAGE_SIZE + 3), { cursor })
        expect(page).toStrictEqual({ sets: [], nextCursor: null, truncated: false })
    })

    it('offsets the cursor into the filtered list', async () => {
        const store = await manySets(40, (n) => (n % 4 === 0 ? `Other ${n}` : `Kept ${n}`))
        const pages = await allPages(store, { q: 'kept' })
        expect(pages.map((page) => page.length)).toStrictEqual([BUILD_SET_LIST_PAGE_SIZE, 10])
        expect(pages[1].map((set) => set.name)).toStrictEqual(Array.from({ length: 40 }, (_, n) => n).filter((n) => n % 4 !== 0).slice(20).map((n) => `Kept ${n}`))
    })
})

describe('listBuildSets filters', () => {
    async function filtered(query: BuildSetListQuery) {
        const { store } = backedStore()
        await addMember(store, memberId(1), 'Fast Castle', ABBASID_DARK_AGE_ORDER)
        await addMember(store, memberId(2), 'Longbow rush')
        await addSet(store, setId(1), 'Abbasid openers', [memberId(1)])
        await addSet(store, setId(2), 'English aggression', [memberId(2)])
        await addSet(store, setId(3), 'Missing members', [memberId(8), memberId(9)])
        return ids((await list(store, query)).sets)
    }

    it.each([
        ['q matching a set name in another case', { q: 'OPENERS' }, [setId(1)]],
        ['q matching only a member name', { q: 'longbow' }, [setId(2)]],
        ['q matching nothing', { q: 'nothing like it' }, []],
        ['q of spaces only, which filters nothing', checkedQuery({ q: '   ' }), [setId(1), setId(2), setId(3)]],
        ['civ held by a member', { civ: 'abbasid' }, [setId(1)]],
        ['civ english, dropping a set with no english member and one with no readable member', { civ: 'english' }, [setId(2)]],
        ['q and civ together', { q: 'a', civ: 'abbasid' }, [setId(1)]],
    ] as [string, BuildSetListQuery, string[]][])('keeps the sets for %s', async (_label, query, expected) => {
        expect(await filtered(query)).toStrictEqual(expected)
    })
})

function checkedQuery(query: unknown): BuildSetListQuery {
    const checked = checkBuildSetListQuery(query)
    if (!checked.ok) throw new Error(`expected ${JSON.stringify(query)} to parse`)
    return checked.query
}

describe('checkBuildSetListQuery', () => {
    it('trims q, keeps civ and cursor, and ignores an unknown parameter', () => {
        expect(checkedQuery({ q: '  rush ', civ: 'english', cursor: '40', page: 'x' })).toStrictEqual({ q: 'rush', civ: 'english', cursor: '40' })
    })

    it('accepts a q of 100 characters', () => {
        expect(checkBuildSetListQuery({ q: 'q'.repeat(100) })).toStrictEqual({ ok: true, query: { q: 'q'.repeat(100) } })
    })

    it.each([
        ['a q of 101 characters', { q: 'q'.repeat(101) }, 'out-of-range', 'q: 101 characters, more than 100'],
        ['a civ outside CIV_IDS', { civ: 'french' }, 'syntax', 'civ: must be one of english, abbasid'],
        ['a cursor that is not digits', { cursor: '2x' }, 'syntax', 'cursor: must be decimal digits'],
        ['a negative cursor', { cursor: '-20' }, 'syntax', 'cursor: must be decimal digits'],
        ['a repeated q', { q: ['a', 'b'] }, 'syntax', 'q: must be a string'],
    ])('refuses %s with one issue', (_label, query, code, message) => {
        expect(checkBuildSetListQuery(query)).toStrictEqual({ ok: false, error: { error: message, issues: [{ code, message }] } })
    })
})

describe('listBuildSets scan cap', () => {
    it.each([
        ['more than', BUILD_SET_LIST_MAX_SCANNED + 1, true, []],
        ['exactly', BUILD_SET_LIST_MAX_SCANNED, false, [setId(0)]],
    ])('with %s BUILD_SET_LIST_MAX_SCANNED sets, summarizes the newest written, truncated %s', async (_label, count, truncated, oldest) => {
        const { store } = backedStore()
        await addSet(store, setId(0), 'Oldest write', undefined, '2027-01-01T00:00:00.000Z')
        for (let n = 1; n < count; n += 1) await addSet(store, setId(n), `Set ${n}`)
        const getSet = vi.spyOn(store, 'getSet')
        const page = await list(store, { q: 'oldest' })
        expect(page).toStrictEqual({ sets: page.sets, nextCursor: null, truncated })
        expect(ids(page.sets)).toStrictEqual(oldest)
        expect(getSet).toHaveBeenCalledTimes(BUILD_SET_LIST_MAX_SCANNED)
    })
})

describe('listBuildSets cache', () => {
    async function cachedStore() {
        const { store } = backedStore()
        await addMember(store, memberId(1), 'Member')
        await addSet(store, setId(1), 'First', [memberId(1)])
        const reads = [vi.spyOn(store, 'listSetIds'), vi.spyOn(store, 'getSet'), vi.spyOn(store, 'getNamed')]
        const counts = () => reads.map((read) => read.mock.calls.length)
        return { store, counts }
    }

    it('answers every query from one fill until BUILD_SET_LIST_CACHE_MS has passed, then reads again', async () => {
        const { store, counts } = await cachedStore()
        expect(ids((await list(store)).sets)).toStrictEqual([setId(1)])
        expect(counts()).toStrictEqual([1, 1, 1])
        await addSet(store, setId(2), 'Second')
        expect((await list(store, { q: 'first', civ: 'english' }, NOW + BUILD_SET_LIST_CACHE_MS - 1)).sets).toHaveLength(1)
        expect(ids((await list(store, {}, NOW + BUILD_SET_LIST_CACHE_MS - 1)).sets)).toStrictEqual([setId(1)])
        expect(counts()).toStrictEqual([1, 1, 1])
        expect(ids((await list(store, {}, NOW + BUILD_SET_LIST_CACHE_MS)).sets)).toStrictEqual([setId(1), setId(2)])
        expect(counts()).toStrictEqual([2, 3, 3])
    })

    it('reads the store again after clearBuildSetListCache, and the refill is cached', async () => {
        const { store, counts } = await cachedStore()
        await list(store)
        await addSet(store, setId(2), 'Second')
        clearBuildSetListCache(store)
        expect(ids((await list(store)).sets)).toStrictEqual([setId(1), setId(2)])
        await list(store)
        expect(counts()).toStrictEqual([2, 3, 3])
    })

    it('clears only the store it is given, and stores never share an entry', async () => {
        const first = (await cachedStore()).store
        const { store: second, counts } = await cachedStore()
        await list(first)
        await list(second)
        await addSet(second, setId(2), 'Second')
        clearBuildSetListCache(first)
        expect(ids((await list(second)).sets)).toStrictEqual([setId(1)])
        expect(counts()).toStrictEqual([1, 1, 1])
    })
})

describe('listBuildSets member civ', () => {
    it('lists a member whose stored build has no civ as english', async () => {
        const { store } = backedStore()
        const { civ: _civ, ...noCiv } = ENGLISH_ORDER
        await addMember(store, memberId(1), 'Old build', noCiv)
        await addSet(store, setId(1), 'Old', [memberId(1)])
        const [set] = (await list(store)).sets
        expect(set.members).toStrictEqual([{ id: memberId(1), name: 'Old build', civ: 'english' }])
    })
})
