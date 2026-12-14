import { afterEach, describe, expect, it, vi } from 'vitest'
import { createMemoryBuildStore, type BuildStore, type MemoryBacking } from './build-store'
import { buildSetKey, buildSetPath, checkBuildSetRequest, newBuildSetId } from './build-sets'
import { buildSetReply, createBuildSetReply } from './build-sets-routes'
import { listBuilds } from './builds'
import { editSecretHash, newEditSecret, type RandomBytes } from './named-builds'
import { createNamedBuildReply } from './named-builds-routes'
import { getterFor, rejectingGetter, withBroken } from './route-test-support'
import { SAVE_RATE_LIMIT } from './save-rate-limit'
import { rateCounterKey } from './saved-builds'
import { buildOrderCatalog } from './schema'
import { ENGLISH } from './test-helpers'

const ENV = 'development'
const CLIENT = 'set-client'
const HOUR = 3_600_000
const NOW = 2_000 * HOUR
const LATER = NOW + 120_000
const A = 'AbCdEfGhIjKlMnOpQrStUv'
const B = 'Bb3_k9-QaB0Nm3_k9-QaB0'
const C = 'Cc3_k9-QaB0Nm3_k9-QaB0'
const UNKNOWN = 'Zz9_k9-QaB0Nm3_k9-QaB0'
const OTHER_SECRET = 'o'.repeat(43)
const SET = { name: 'FC vs feudal rush', members: [A, B] }
const DATA_PATCH = '17.1.12388'
const OLDER_PATCH = '17.0.12182'
const NAMED_BODY = { buildOrder: listBuilds()[0], durationSeconds: 600 }

const STORAGE_DOWN = { status: 503, body: { error: 'storage is unavailable; try again later' } }
const SET_NOT_FOUND = { status: 404, body: { error: 'no build set with that id' } }
const SET_CHANGED = { status: 412, body: { error: 'the build set has changed since that revision' } }
const SET_UNREADABLE = { status: 500, body: { error: 'the stored build set could not be read' } }
const ID_NOT_CREATED = { status: 500, body: { error: 'the build id could not be created' } }

afterEach(() => {
    vi.restoreAllMocks()
})

const quietErrors = () => vi.spyOn(console, 'error').mockImplementation(() => {})

// A memory store whose backing the test reads directly: the stored JSON per key and the client's counter.
function backedStore() {
    const backing: MemoryBacking = { builds: new Map(), counters: new Map() }
    const store = createMemoryBuildStore(ENV, backing)
    const slots = () => backing.counters.get(rateCounterKey(ENV, CLIENT))?.count ?? 0
    const storedSet = (id: string) => JSON.parse(backing.builds.get(buildSetKey(ENV, id)) ?? 'null')
    return { backing, store, slots, storedSet }
}

type Source = BuildStore | (() => Promise<BuildStore>)
const getter = (source: Source) => (typeof source === 'function' ? source : getterFor(source))

function postSet(source: Source, body: unknown = SET, options: { method?: string; random?: RandomBytes; nowMs?: number } = {}) {
    return createBuildSetReply({ method: options.method ?? 'POST', body, clientKey: CLIENT }, { store: getter(source), dataPatch: DATA_PATCH, nowMs: options.nowMs ?? NOW, random: options.random })
}

interface SetRequest {
    method?: string
    body?: unknown
    authorization?: string
    ifMatch?: string
    env?: string | null
    nowMs?: number
}

function onSet(source: Source, id: unknown, request: SetRequest = {}) {
    return buildSetReply(
        { method: request.method ?? 'GET', id, body: request.body, authorization: request.authorization, ifMatch: request.ifMatch, clientKey: CLIENT },
        { store: getter(source), dataPatch: DATA_PATCH, env: request.env === undefined ? ENV : request.env, nowMs: request.nowMs ?? LATER },
    )
}

const putSet = (source: Source, id: unknown, secret: string | undefined, request: SetRequest = {}) =>
    onSet(source, id, { body: SET, ifMatch: '"1"', authorization: secret === undefined ? undefined : `Bearer ${secret}`, ...request, method: 'PUT' })

async function stored(store: BuildStore, body: unknown = SET) {
    const reply = await postSet(store, body)
    expect(reply.status).toBe(201)
    return reply.body as { id: string; editSecret: string }
}

describe('createBuildSetReply', () => {
    it('answers 405 with Allow: POST for any other method, never asking for the store', async () => {
        const source = getterFor(createMemoryBuildStore())
        expect(await postSet(source, SET, { method: 'PUT' })).toStrictEqual({ status: 405, headers: { Allow: 'POST' }, body: { error: 'method PUT is not allowed; use POST' } })
        expect(source).not.toHaveBeenCalled()
    })

    it.each([
        ['a body that is not an object', 'set'],
        ['a duplicate member', { name: 'x', members: [A, A] }],
        ['a 4th member', { name: 'x', members: [A, B, C, UNKNOWN] }],
        ['a body over the byte limit', { name: 'n'.repeat(5_000), members: [A] }],
    ])('answers %s with the check error before the store, so no slot is spent', async (_label, body) => {
        const source = getterFor(createMemoryBuildStore())
        const checked = checkBuildSetRequest(body)
        if (checked.ok) throw new Error('expected the body to be refused')
        expect(await postSet(source, body)).toStrictEqual({ status: checked.status, body: checked.error })
        expect(source).not.toHaveBeenCalled()
    })

    it.each([
        ['for the id', (): Uint8Array => {
            throw new Error('no entropy')
        }],
        ['for the edit secret only', (count: number) => {
            if (count === 32) throw new Error('no entropy')
            return new Uint8Array(count)
        }],
    ])('answers 500 when random throws %s, logging it, before any store call', async (_label, random) => {
        const error = quietErrors()
        const source = getterFor(createMemoryBuildStore())
        expect(await postSet(source, SET, { random })).toStrictEqual(ID_NOT_CREATED)
        expect(error).toHaveBeenCalledExactlyOnceWith('builds: id generation failed', new Error('no entropy'))
        expect(source).not.toHaveBeenCalled()
    })

    it('answers 500 and logs a collision when the generated id is already stored', async () => {
        const error = quietErrors()
        const { store } = backedStore()
        const random: RandomBytes = (count) => new Uint8Array(count).fill(9)
        expect((await postSet(store, SET, { random })).status).toBe(201)
        expect(await postSet(store, { name: 'Second', members: [C] }, { random })).toStrictEqual(ID_NOT_CREATED)
        expect(error).toHaveBeenCalledExactlyOnceWith('builds: build set id collision')
    })

    it.each([
        ['the store getter rejects', () => rejectingGetter()],
        ['createSet throws', () => withBroken(createMemoryBuildStore(), { createSet: () => Promise.reject(new Error('put down')) })],
    ])('answers 503 when %s', async (_label, source) => {
        quietErrors()
        expect(await postSet(source())).toStrictEqual(STORAGE_DOWN)
    })

    it.each([[[A]], [[A, B]], [[A, B, C]]])('answers 201 for members %j and stores revision 1 under build-sets/ with only the secret hash', async (members) => {
        const { backing, store, storedSet } = backedStore()
        const random: RandomBytes = (count) => Uint8Array.from({ length: count }, (_, index) => (index * 5 + count) % 256)
        const id = newBuildSetId(random)
        const editSecret = newEditSecret(random)
        const updatedAt = new Date(NOW).toISOString()
        expect(await postSet(store, { name: 'Set', members }, { random })).toStrictEqual({
            status: 201,
            headers: { ETag: '"1"' },
            body: { id, path: `/apps/aoe4-build-order?s=${id}`, editSecret, revision: 1, updatedAt },
        })
        expect([...backing.builds.keys()]).toStrictEqual([`${ENV}/build-sets/${id}.json`])
        expect(storedSet(id)).toStrictEqual({
            version: 1,
            name: 'Set',
            members,
            dataPatch: DATA_PATCH,
            revision: 1,
            createdAt: updatedAt,
            updatedAt,
            secretHash: await editSecretHash(editSecret),
        })
    })

    it('stores the name trimmed', async () => {
        const { store, storedSet } = backedStore()
        const { id } = await stored(store, { name: '  Spaced name \t', members: [A] })
        expect(storedSet(id).name).toBe('Spaced name')
    })

    it('accepts members that name no stored build, reading no build record', async () => {
        const { store } = backedStore()
        const reads = [vi.spyOn(store, 'getNamed'), vi.spyOn(store, 'getBuild'), vi.spyOn(store, 'getSet')]
        await stored(store, { name: 'Unknown members', members: [UNKNOWN] })
        expect(reads.map((read) => read.mock.calls.length)).toStrictEqual([0, 0, 0])
    })
})

describe('build set writes and the shared rate budget', () => {
    const catalog = buildOrderCatalog(ENGLISH)
    const postNamed = (store: BuildStore) => createNamedBuildReply({ method: 'POST', body: NAMED_BODY, clientKey: CLIENT }, { store: getterFor(store), catalog, nowMs: NOW })

    it('refuses a set POST with 429 and Retry-After once named-build creates spent the budget', async () => {
        const { store, slots } = backedStore()
        for (let index = 0; index < SAVE_RATE_LIMIT.maxSaves; index += 1) expect((await postNamed(store)).status).toBe(201)
        const createSet = vi.spyOn(store, 'createSet')
        expect(await postSet(store)).toStrictEqual({ status: 429, headers: { 'Retry-After': '3600' }, body: { error: 'too many saves from this client; try again later' } })
        expect(createSet).not.toHaveBeenCalled()
        expect(slots()).toBe(SAVE_RATE_LIMIT.maxSaves)
    })

    it('refuses a named-build create once set writes spent the budget', async () => {
        const { store } = backedStore()
        const { id, editSecret } = await stored(store)
        for (let revision = 1; revision < SAVE_RATE_LIMIT.maxSaves; revision += 1) {
            expect((await putSet(store, id, editSecret, { ifMatch: `"${revision}"` })).status).toBe(200)
        }
        expect((await postNamed(store)).status).toBe(429)
    })

    it('refuses a set PUT with 429 and Retry-After before reading the set', async () => {
        const { store } = backedStore()
        const { id, editSecret } = await stored(store)
        for (let index = 1; index < SAVE_RATE_LIMIT.maxSaves; index += 1) await postNamed(store)
        const getSet = vi.spyOn(store, 'getSet')
        expect(await putSet(store, id, editSecret, { nowMs: NOW + 1_000 })).toStrictEqual({
            status: 429,
            headers: { 'Retry-After': '3599' },
            body: { error: 'too many saves from this client; try again later' },
        })
        expect(getSet).not.toHaveBeenCalled()
    })
})

describe('buildSetReply, methods', () => {
    it.each([
        ['POST', 'development', 'GET, PUT, DELETE'],
        ['PATCH', 'preview', 'GET, PUT, DELETE'],
        ['POST', 'production', 'GET, PUT'],
        ['DELETE', 'production', 'GET, PUT'],
        ['DELETE', null, 'GET, PUT'],
    ])('answers 405 for %s in %s with Allow: %s, never asking for the store', async (method, env, allow) => {
        const source = getterFor(createMemoryBuildStore())
        expect(await onSet(source, A, { method, env })).toStrictEqual({
            status: 405,
            headers: { Allow: allow },
            body: { error: `method ${method} is not allowed; use ${allow.split(', ').join(' or ')}` },
        })
        expect(source).not.toHaveBeenCalled()
    })

    it.each(['production', null])('keeps a set readable after a DELETE in %s', async (env) => {
        const { store } = backedStore()
        const { id } = await stored(store)
        expect((await onSet(store, id, { method: 'DELETE', env })).status).toBe(405)
        expect((await onSet(store, id, { env })).status).toBe(200)
    })
})

describe('buildSetReply, GET and DELETE', () => {
    it('answers 200 with every stored field but secretHash, no-store and the revision ETag', async () => {
        const { store, storedSet } = backedStore()
        const { id } = await stored(store)
        const { secretHash, ...shown } = storedSet(id)
        expect(secretHash).toMatch(/^[A-Za-z0-9_-]{43}$/)
        expect(await onSet(store, id)).toStrictEqual({ status: 200, headers: { 'Cache-Control': 'no-store', ETag: '"1"' }, body: { ...shown, id } })
    })

    it.each([
        ['a malformed id', 'AbCdEfGhIjK'],
        ['an id with no set', UNKNOWN],
        ['no id', undefined],
    ])('answers the same 404 for %s', async (_label, id) => {
        expect(await onSet(createMemoryBuildStore(), id)).toStrictEqual(SET_NOT_FOUND)
    })

    it('answers 500 for a stored value that fails the set schema, and logs it', async () => {
        const error = quietErrors()
        const store = createMemoryBuildStore()
        await store.createSet(A, JSON.stringify({ version: 1, name: 'x', members: [B, B], revision: 1 }))
        expect(await onSet(store, A)).toStrictEqual(SET_UNREADABLE)
        expect(error).toHaveBeenCalledExactlyOnceWith('builds: stored build set failed its schema', expect.any(Error))
    })

    it.each(['GET', 'DELETE'])('answers 503 for %s when the store throws', async (method) => {
        quietErrors()
        const broken = withBroken(createMemoryBuildStore(), { getSet: () => Promise.reject(new Error('down')), deleteSet: () => Promise.reject(new Error('down')) })
        expect(await onSet(broken, A, { method })).toStrictEqual(STORAGE_DOWN)
    })

    it('answers 204 for a DELETE outside production, then 404 to a GET, spending no slot', async () => {
        const { store, slots } = backedStore()
        const { id } = await stored(store)
        expect(await onSet(store, id, { method: 'DELETE' })).toStrictEqual({ status: 204 })
        expect(await onSet(store, id)).toStrictEqual(SET_NOT_FOUND)
        expect(slots()).toBe(1)
    })

    it.each([
        ['a well-formed id with no set', UNKNOWN, { status: 204 }],
        ['a malformed id', 'abc', SET_NOT_FOUND],
    ])('answers a DELETE of %s', async (_label, id, expected) => {
        expect(await onSet(createMemoryBuildStore(), id, { method: 'DELETE' })).toStrictEqual(expected)
    })
})

describe('buildSetReply, PUT check order', () => {
    it.each([
        ['a malformed id 404 before a missing bearer 401', 'abc', { authorization: undefined }, 404],
        ['a missing bearer 401 before a missing If-Match 428', A, { authorization: undefined, ifMatch: undefined }, 401],
        ['a malformed bearer 401', A, { authorization: `Basic ${OTHER_SECRET}` }, 401],
        ['a missing If-Match 428 before an invalid body 400', A, { ifMatch: undefined, body: [] }, 428],
        ['a missing If-Match 428 before an oversized body 413', A, { ifMatch: undefined, body: { name: 'n'.repeat(5_000), members: [A] } }, 428],
        ['an invalid body 400', A, { body: { name: 'x', members: [] } }, 400],
        ['an oversized body 413', A, { body: { name: 'n'.repeat(5_000), members: [A] } }, 413],
    ])('answers %s, before any store call', async (_label, id, request, status) => {
        const source = getterFor(createMemoryBuildStore())
        expect((await putSet(source, id, OTHER_SECRET, request)).status).toBe(status)
        expect(source).not.toHaveBeenCalled()
    })

    it('answers 401 with WWW-Authenticate: Bearer', async () => {
        expect(await putSet(createMemoryBuildStore(), A, undefined)).toStrictEqual({ status: 401, headers: { 'WWW-Authenticate': 'Bearer' }, body: { error: 'an edit secret is required' } })
    })

    it('answers 429 for a spent budget before checking that the set exists', async () => {
        const { store } = backedStore()
        for (let index = 0; index < SAVE_RATE_LIMIT.maxSaves; index += 1) await postSet(store)
        expect((await putSet(store, UNKNOWN, OTHER_SECRET, { nowMs: NOW })).status).toBe(429)
    })

    it('answers 403 for a wrong secret before 412 for a stale revision, writing nothing', async () => {
        const { store, storedSet } = backedStore()
        const { id } = await stored(store)
        const before = storedSet(id)
        expect(await putSet(store, id, OTHER_SECRET, { ifMatch: '"4"' })).toStrictEqual({ status: 403, body: { error: 'the edit secret does not match' } })
        expect(storedSet(id)).toStrictEqual(before)
    })

    it('answers 412 for the right secret with a stale revision and logs the mismatch', async () => {
        const error = quietErrors()
        const { store, storedSet } = backedStore()
        const { id, editSecret } = await stored(store)
        const before = storedSet(id)
        expect(await putSet(store, id, editSecret, { ifMatch: '"2"' })).toStrictEqual(SET_CHANGED)
        expect(storedSet(id)).toStrictEqual(before)
        expect(error).toHaveBeenCalledExactlyOnceWith('builds: build set revision mismatch', { id, ifMatch: 2, stored: 1 })
    })

    it('answers 500 for a stored value that fails the set schema', async () => {
        quietErrors()
        const store = createMemoryBuildStore()
        await store.createSet(A, JSON.stringify({ ...SET, version: 1, revision: 1 }))
        expect(await putSet(store, A, OTHER_SECRET)).toStrictEqual(SET_UNREADABLE)
    })

    type Made = { id: string; editSecret: string }
    it.each([
        ['an unknown id 404', (store: BuildStore) => putSet(store, UNKNOWN, OTHER_SECRET), 404],
        ['a wrong secret 403', (store: BuildStore, made: Made) => putSet(store, made.id, OTHER_SECRET), 403],
        ['a stale revision 412', (store: BuildStore, made: Made) => putSet(store, made.id, made.editSecret, { ifMatch: '"3"' }), 412],
        ['a 200', (store: BuildStore, made: Made) => putSet(store, made.id, made.editSecret), 200],
    ])('spends one slot on %s', async (_label, request, status) => {
        quietErrors()
        const { store, slots } = backedStore()
        const made = await stored(store)
        expect((await request(store, made)).status).toBe(status)
        expect(slots()).toBe(2)
    })

    it.each([
        ['a 401', { authorization: undefined }, 401],
        ['a 428', { ifMatch: undefined }, 428],
        ['a 400', { body: { name: 'x', members: [A, A] } }, 400],
    ])('spends no slot on %s', async (_label, request, status) => {
        const { store, slots } = backedStore()
        const { id, editSecret } = await stored(store)
        expect((await putSet(store, id, editSecret, request)).status).toBe(status)
        expect(slots()).toBe(1)
    })
})

describe('buildSetReply, PUT replaced', () => {
    it('replaces the name and members as the next revision, keeping createdAt, secretHash and the id', async () => {
        const { store, storedSet } = backedStore()
        const { id, editSecret } = await stored(store)
        const before = storedSet(id)
        const updatedAt = new Date(LATER).toISOString()
        expect(updatedAt).not.toBe(before.updatedAt)
        const next = { name: ' Renamed set ', members: [C, A, UNKNOWN] }
        expect(await putSet(store, id, editSecret, { body: next })).toStrictEqual({
            status: 200,
            headers: { ETag: '"2"' },
            body: { id, path: buildSetPath(id), revision: 2, updatedAt },
        })
        expect(storedSet(id)).toStrictEqual({ ...before, name: 'Renamed set', members: [C, A, UNKNOWN], revision: 2, updatedAt })
        expect((await onSet(store, id)).body).toMatchObject({ id, name: 'Renamed set', members: [C, A, UNKNOWN], revision: 2 })
    })

    it('writes the next revision for a PUT of the stored name and members', async () => {
        const { store, storedSet } = backedStore()
        const { id, editSecret } = await stored(store)
        const reply = await putSet(store, id, editSecret, { body: SET })
        expect(reply).toMatchObject({ status: 200, headers: { ETag: '"2"' } })
        expect(storedSet(id).revision).toBe(2)
    })

    it('lets one of two PUTs that read the same revision win, answering 412 to the other and keeping the winner', async () => {
        const error = quietErrors()
        const { store, storedSet } = backedStore()
        const { id, editSecret } = await stored(store)
        let release = () => {}
        const bothRead = new Promise<void>((resolve) => (release = resolve))
        let reads = 0
        const held = withBroken(store, {
            getSet: async (setId) => {
                const found = await store.getSet(setId)
                reads += 1
                if (reads === 2) release()
                await bothRead
                return found
            },
        })
        const bodies = [{ name: 'First', members: [A] }, { name: 'Second', members: [B] }]
        const replies = await Promise.all(bodies.map((body) => putSet(held, id, editSecret, { body })))
        expect(replies.map((reply) => reply.status).sort()).toStrictEqual([200, 412])
        const winner = bodies[replies.findIndex((reply) => reply.status === 200)]
        expect(storedSet(id)).toMatchObject({ ...winner, revision: 2 })
        expect(error).toHaveBeenCalledExactlyOnceWith('builds: build set store etag conflict', { id, revision: 1 })
    })

    it('answers 503 when replaceSet throws', async () => {
        quietErrors()
        const { store } = backedStore()
        const { id, editSecret } = await stored(store)
        expect(await putSet(withBroken(store, { replaceSet: () => Promise.reject(new Error('swap down')) }), id, editSecret)).toStrictEqual(STORAGE_DOWN)
    })
})

describe('build set dataPatch', () => {
    const STORED_PATCHES = [
        ['an older patch', OLDER_PATCH],
        ['no patch', undefined],
    ] as const

    // A revision 1 set stored at A with the given patch, or none, as a set saved before records carried one.
    async function storedWithPatch(dataPatch: string | undefined) {
        const { store, storedSet } = backedStore()
        const editSecret = newEditSecret()
        const at = new Date(NOW).toISOString()
        const record = { version: 1, ...SET, revision: 1, createdAt: at, updatedAt: at, secretHash: await editSecretHash(editSecret), ...(dataPatch === undefined ? {} : { dataPatch }) }
        await store.createSet(A, JSON.stringify(record))
        return { store, storedSet, editSecret, record }
    }

    it.each(STORED_PATCHES)('PUT over a set with %s stores deps.dataPatch and the request name and members', async (_label, dataPatch) => {
        const { store, storedSet, editSecret, record } = await storedWithPatch(dataPatch)
        const next = { name: 'Next', members: [C, UNKNOWN] }
        expect((await putSet(store, A, editSecret, { body: next })).status).toBe(200)
        expect(storedSet(A)).toStrictEqual({ ...record, ...next, dataPatch: DATA_PATCH, revision: 2, updatedAt: new Date(LATER).toISOString() })
    })

    it.each(STORED_PATCHES)('GET of a set with %s returns exactly its stored fields but secretHash', async (_label, dataPatch) => {
        const { store, record } = await storedWithPatch(dataPatch)
        const { secretHash: _secretHash, ...shown } = record
        expect((await onSet(store, A)).body).toStrictEqual({ ...shown, id: A })
    })

    it.each([
        ['POST', (store: BuildStore) => postSet(store, { ...SET, dataPatch: DATA_PATCH })],
        ['PUT', (store: BuildStore) => putSet(store, A, OTHER_SECRET, { body: { ...SET, dataPatch: DATA_PATCH } })],
    ])('answers a %s body carrying dataPatch with 400 naming the unknown field', async (_label, request) => {
        const message = 'request body: unknown field "dataPatch"'
        expect(await request(createMemoryBuildStore())).toStrictEqual({ status: 400, body: { error: message, issues: [{ code: 'syntax', message }] } })
    })
})
