import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, utimesSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import path from 'node:path'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { BUILDS_LOCAL_DIR_DEFAULT, buildStoreFromEnv, createFileBuildStore, createMemoryBuildStore, nextCounter, type BuildStore, type CounterResult, type MemoryBacking } from './build-store'

const blobFactory = vi.hoisted(() => ({ create: vi.fn(), imported: vi.fn() }))

vi.mock('./blob-build-store', () => {
    blobFactory.imported()
    return { createBlobBuildStore: blobFactory.create }
})

const ID = 'Zx3_k9-QaB0'
const OTHER_ID = 'Ab3_k9-QaB1'
const HOUR = 3_600_000
const W = 1_000 * HOUR

const processEnv = (values: Record<string, string | undefined>) => values as NodeJS.ProcessEnv

let dir: string
const emptyBacking = (): MemoryBacking => ({ builds: new Map(), counters: new Map() })
let backing = emptyBacking()

beforeEach(() => {
    backing = emptyBacking()
    dir = mkdtempSync(path.join(tmpdir(), 'build-store-'))
})

afterEach(() => {
    rmSync(dir, { recursive: true, force: true })
})

const factories: [string, (env: string) => BuildStore][] = [
    ['memory', (env) => createMemoryBuildStore(env, backing)],
    ['file', (env) => createFileBuildStore(dir, env)],
]

const LIMIT = 30

async function counts(store: BuildStore, clientKey: string, windows: number[], limit = LIMIT) {
    const results: CounterResult[] = []
    for (const windowStart of windows) results.push(await store.bumpCounter(clientKey, windowStart, limit))
    return results.map((result) => (typeof result === 'string' ? result : result.count))
}

describe('nextCounter', () => {
    it.each([
        ['same window below the limit', { windowStart: W, count: 7 }, { windowStart: W, count: 8 }],
        ['same window one below the limit', { windowStart: W, count: LIMIT - 1 }, { windowStart: W, count: LIMIT }],
        ['same window at the limit', { windowStart: W, count: LIMIT }, 'refused'],
        ['same window above the limit', { windowStart: W, count: LIMIT + 5 }, 'refused'],
        ['an older window at the limit', { windowStart: W - HOUR, count: LIMIT }, { windowStart: W, count: 1 }],
        ['null', null, { windowStart: W, count: 1 }],
        ['a count that is not a number', { windowStart: W, count: '7' }, { windowStart: W, count: 1 }],
    ])('steps %s', (_label, stored, expected) => {
        expect(nextCounter(stored, W, LIMIT)).toStrictEqual(expected)
    })
})

describe.each(factories)('%s build store', (_label, makeStore) => {
    it('refuses the 31st bump at limit 30 without writing, so limit 31 then counts 31', async () => {
        const store = makeStore('development')
        expect(await counts(store, 'c', Array(LIMIT).fill(W))).toStrictEqual(Array.from({ length: LIMIT }, (_, index) => index + 1))
        expect(await counts(store, 'c', [W, W])).toStrictEqual(['refused', 'refused'])
        expect(await counts(store, 'c', [W], LIMIT + 1)).toStrictEqual([LIMIT + 1])
    })

    it('creates a build once and never overwrites it', async () => {
        const store = makeStore('development')
        expect(await store.putBuild(ID, JSON.stringify({ a: 1 }))).toBe('created')
        expect(await store.getBuild(ID)).toStrictEqual({ a: 1 })
        expect(await store.putBuild(ID, JSON.stringify({ a: 2 }))).toBe('exists')
        expect(await store.getBuild(ID)).toStrictEqual({ a: 1 })
    })

    it('reads an absent build as null', async () => {
        expect(await makeStore('development').getBuild(ID)).toBeNull()
    })

    it('deletes a stored build and accepts deleting an absent one', async () => {
        const store = makeStore('development')
        await store.putBuild(ID, '{}')
        await store.deleteBuild(ID)
        expect(await store.getBuild(ID)).toBeNull()
        await expect(store.deleteBuild(OTHER_ID)).resolves.toBeUndefined()
    })

    it('counts within a window and restarts in any other window', async () => {
        expect(await counts(makeStore('development'), 'c', [W, W, W, W + HOUR, W])).toStrictEqual([1, 2, 3, 1, 1])
    })

    it('keeps separate counters per client key', async () => {
        const store = makeStore('development')
        expect(await counts(store, 'a', [W, W])).toStrictEqual([1, 2])
        expect(await counts(store, 'b', [W])).toStrictEqual([1])
        expect(await counts(store, 'a', [W])).toStrictEqual([3])
    })

    it('shares neither builds nor counters between envs', async () => {
        const preview = makeStore('preview')
        const production = makeStore('production')
        await preview.putBuild(ID, '{"env":"preview"}')
        expect(await production.getBuild(ID)).toBeNull()
        expect(await production.putBuild(ID, '{"env":"production"}')).toBe('created')
        expect(await preview.getBuild(ID)).toStrictEqual({ env: 'preview' })
        expect(await counts(preview, 'c', [W, W])).toStrictEqual([1, 2])
        expect(await counts(production, 'c', [W])).toStrictEqual([1])
    })

    it('loses no update under ten concurrent bumps of one key', async () => {
        const store = makeStore('development')
        const results = await Promise.all(Array.from({ length: 10 }, () => store.bumpCounter('c', W, LIMIT)))
        expect(results).not.toContain('contended')
        expect(results.map((result) => (typeof result === 'string' ? 0 : result.count)).sort((a, b) => a - b)).toStrictEqual([1, 2, 3, 4, 5, 6, 7, 8, 9, 10])
        expect(await store.bumpCounter('c', W, LIMIT)).toStrictEqual({ windowStart: W, count: 11 })
    })
})

const NAMED_ID = 'Nm3_k9-QaB0Nm3_k9-QaB0'

async function storedNamed(store: BuildStore, value: unknown) {
    expect(await store.createNamed(NAMED_ID, JSON.stringify(value))).toBe('created')
    const stored = await store.getNamed(NAMED_ID)
    if (stored === null) throw new Error('the named build was not stored')
    return stored
}

describe.each(factories)('%s named builds', (_label, makeStore) => {
    it('creates a named build once and never overwrites it', async () => {
        const store = makeStore('development')
        await storedNamed(store, { a: 1 })
        expect(await store.createNamed(NAMED_ID, JSON.stringify({ a: 2 }))).toBe('exists')
        expect((await store.getNamed(NAMED_ID))?.value).toStrictEqual({ a: 1 })
    })

    it('reads an absent named build as null', async () => {
        expect(await makeStore('development').getNamed(NAMED_ID)).toBeNull()
    })

    it('reads the stored value with a non-empty string etag', async () => {
        const { value, etag } = await storedNamed(makeStore('development'), { a: 1 })
        expect(value).toStrictEqual({ a: 1 })
        expect(typeof etag).toBe('string')
        expect(etag.length).toBeGreaterThan(0)
    })

    it('replaces with the current etag and then reads the new value under a new etag', async () => {
        const store = makeStore('development')
        const first = await storedNamed(store, { revision: 1 })
        expect(await store.replaceNamed(NAMED_ID, JSON.stringify({ revision: 2 }), first.etag)).toBe('replaced')
        const second = await store.getNamed(NAMED_ID)
        expect(second?.value).toStrictEqual({ revision: 2 })
        expect(second?.etag).not.toBe(first.etag)
    })

    it('refuses a stale etag and keeps the first replacement', async () => {
        const store = makeStore('development')
        const { etag } = await storedNamed(store, { revision: 1 })
        expect(await store.replaceNamed(NAMED_ID, JSON.stringify({ revision: 2 }), etag)).toBe('replaced')
        expect(await store.replaceNamed(NAMED_ID, JSON.stringify({ revision: 3 }), etag)).toBe('conflict')
        expect((await store.getNamed(NAMED_ID))?.value).toStrictEqual({ revision: 2 })
    })

    it('answers conflict for an absent id and does not create it', async () => {
        const store = makeStore('development')
        expect(await store.replaceNamed(NAMED_ID, '{"revision":2}', 'any-etag')).toBe('conflict')
        expect(await store.getNamed(NAMED_ID)).toBeNull()
    })

    it('lets only one of two concurrent replaces with the same etag win', async () => {
        const store = makeStore('development')
        const { etag } = await storedNamed(store, { revision: 1 })
        const results = await Promise.all([
            store.replaceNamed(NAMED_ID, JSON.stringify({ writer: 'a' }), etag),
            store.replaceNamed(NAMED_ID, JSON.stringify({ writer: 'b' }), etag),
        ])
        expect([...results].sort()).toStrictEqual(['conflict', 'replaced'])
        const winner = results[0] === 'replaced' ? 'a' : 'b'
        expect((await store.getNamed(NAMED_ID))?.value).toStrictEqual({ writer: winner })
    })

    it('deletes a named build and accepts deleting an absent one', async () => {
        const store = makeStore('development')
        await storedNamed(store, {})
        await store.deleteNamed(NAMED_ID)
        expect(await store.getNamed(NAMED_ID)).toBeNull()
        await expect(store.deleteNamed(NAMED_ID)).resolves.toBeUndefined()
    })

    it('keeps named builds and saved builds under separate keys for the same id', async () => {
        const store = makeStore('development')
        expect(await store.putBuild(NAMED_ID, '{"kind":"saved"}')).toBe('created')
        expect(await store.createNamed(NAMED_ID, '{"kind":"named"}')).toBe('created')
        expect(await store.getBuild(NAMED_ID)).toStrictEqual({ kind: 'saved' })
        expect((await store.getNamed(NAMED_ID))?.value).toStrictEqual({ kind: 'named' })
    })

    it('shares no named build between envs', async () => {
        const preview = makeStore('preview')
        const production = makeStore('production')
        await storedNamed(preview, { env: 'preview' })
        expect(await production.getNamed(NAMED_ID)).toBeNull()
        expect(await production.createNamed(NAMED_ID, '{"env":"production"}')).toBe('created')
        expect((await preview.getNamed(NAMED_ID))?.value).toStrictEqual({ env: 'preview' })
    })
})

const SET_ID = NAMED_ID

// Each row acts on a fresh store and returns what it read, in order.
const SET_ROWS: [string, (store: BuildStore) => Promise<unknown[]>, unknown[]][] = [
    ['createSet gives created, then exists and keeps the first value', async (store) => [
        await store.createSet(SET_ID, '{"a":1}'),
        await store.createSet(SET_ID, '{"a":2}'),
        (await store.getSet(SET_ID))?.value,
    ], ['created', 'exists', { a: 1 }]],
    ['getSet reads an absent set as null', async (store) => [await store.getSet(SET_ID)], [null]],
    ['replaceSet with the current etag replaces, and the new value reads under a new etag', async (store) => {
        await store.createSet(SET_ID, '{"revision":1}')
        const first = await store.getSet(SET_ID)
        const result = await store.replaceSet(SET_ID, '{"revision":2}', first?.etag ?? '')
        const second = await store.getSet(SET_ID)
        return [result, second?.value, second?.etag === first?.etag]
    }, ['replaced', { revision: 2 }, false]],
    ['replaceSet with a stale etag conflicts and keeps the first replacement', async (store) => {
        await store.createSet(SET_ID, '{"revision":1}')
        const { etag } = (await store.getSet(SET_ID))!
        return [
            await store.replaceSet(SET_ID, '{"revision":2}', etag),
            await store.replaceSet(SET_ID, '{"revision":3}', etag),
            (await store.getSet(SET_ID))?.value,
        ]
    }, ['replaced', 'conflict', { revision: 2 }]],
    ['replaceSet of an absent set conflicts and creates nothing', async (store) => [
        await store.replaceSet(SET_ID, '{"revision":2}', 'any-etag'),
        await store.getSet(SET_ID),
    ], ['conflict', null]],
    ['deleteSet removes a set and resolves for an absent one', async (store) => {
        await store.createSet(SET_ID, '{}')
        await store.deleteSet(SET_ID)
        return [await store.getSet(SET_ID), await store.deleteSet(SET_ID)]
    }, [null, undefined]],
    ['a set id equal to a named-build and a saved-build id addresses its own record', async (store) => {
        await store.putBuild(SET_ID, '{"kind":"saved"}')
        await store.createNamed(SET_ID, '{"kind":"named"}')
        const created = await store.createSet(SET_ID, '{"kind":"set"}')
        await store.deleteSet(SET_ID)
        return [created, await store.getBuild(SET_ID), (await store.getNamed(SET_ID))?.value]
    }, ['created', { kind: 'saved' }, { kind: 'named' }]],
]

describe.each(factories)('%s build sets', (_label, makeStore) => {
    it.each(SET_ROWS)('%s', async (_row, act, expected) => {
        expect(await act(makeStore('development'))).toStrictEqual(expected)
    })
})

const LISTED = ['Aa3_k9-QaB0Nm3_k9-QaB0', 'Bb3_k9-QaB0Nm3_k9-QaB0', 'Cc3_k9-QaB0Nm3_k9-QaB0']

describe.each(factories)('%s listSetIds', (label, makeStore) => {
    // Writes at increasing times: the memory store orders by write, the file store by mtime, which a fast run can tie.
    let clock = 0
    async function written(store: BuildStore, write: () => Promise<unknown>, id: string) {
        await write()
        clock += 1
        if (label === 'file') utimesSync(path.join(dir, 'development', 'build-sets', `${id}.json`), clock, clock)
        return store
    }

    it('lists the ids of this env only, newest write first, a replace counting as a write', async () => {
        const store = makeStore('development')
        await makeStore('preview').createSet(LISTED[1], '{}')
        await store.createNamed(LISTED[0], '{}')
        await store.putBuild(ID, '{}')
        for (const id of LISTED) await written(store, () => store.createSet(id, '{"revision":1}'), id)
        expect(await store.listSetIds()).toStrictEqual([LISTED[2], LISTED[1], LISTED[0]])
        const { etag } = (await store.getSet(LISTED[0]))!
        await written(store, () => store.replaceSet(LISTED[0], '{"revision":2}', etag), LISTED[0])
        expect(await store.listSetIds()).toStrictEqual([LISTED[0], LISTED[2], LISTED[1]])
    })

    it('drops a deleted set', async () => {
        const store = makeStore('development')
        for (const id of LISTED) await written(store, () => store.createSet(id, '{}'), id)
        await store.deleteSet(LISTED[1])
        expect(await store.listSetIds()).toStrictEqual([LISTED[2], LISTED[0]])
    })

    it('lists nothing for a store with no sets', async () => {
        expect(await makeStore('development').listSetIds()).toStrictEqual([])
    })
})

describe('listSetIds over keys that are not a set', () => {
    it.each([
        ['an id one character short', 'development/build-sets/Aa3_k9-QaB0Nm3_k9-QaB.json'],
        ['an id with a character outside base64url', 'development/build-sets/Aa3_k9-QaB0Nm3_k9-Qa+0.json'],
        ['a well-formed id without .json', 'development/build-sets/Aa3_k9-QaB0Nm3_k9-QaB1.txt'],
        ['a well-formed id in a subfolder', 'development/build-sets/x/Aa3_k9-QaB0Nm3_k9-QaB1.json'],
    ])('skips %s on the memory store', async (_label, key) => {
        backing.builds.set(key, '{}')
        const store = createMemoryBuildStore('development', backing)
        await store.createSet(LISTED[0], '{}')
        expect(await store.listSetIds()).toStrictEqual([LISTED[0]])
    })

    it.each([
        ['an id one character short', 'Aa3_k9-QaB0Nm3_k9-QaB.json'],
        ['a well-formed id without .json', 'Aa3_k9-QaB0Nm3_k9-QaB1.txt'],
        ['a folder with a well-formed set name', 'Aa3_k9-QaB0Nm3_k9-QaB1.json/'],
    ])('skips %s in the file store directory', async (_label, name) => {
        const store = createFileBuildStore(dir, 'development')
        await store.createSet(LISTED[0], '{}')
        const file = path.join(dir, 'development', 'build-sets', name)
        if (name.endsWith('/')) mkdirSync(file)
        else writeFileSync(file, '{}')
        expect(await store.listSetIds()).toStrictEqual([LISTED[0]])
    })
})

describe('file build store, build sets', () => {
    it('writes a set to <dir>/<env>/build-sets/<id>.json', async () => {
        await createFileBuildStore(dir, 'preview').createSet(SET_ID, '{"x":1}')
        expect(readFileSync(path.join(dir, 'preview', 'build-sets', `${SET_ID}.json`), 'utf8')).toBe('{"x":1}')
    })

    it.each([
        ['leaves the directory', '../../../escaped', 'escaped.json'],
        ['stays inside but aliases a named build', `../named-builds/${NAMED_ID}`, path.join('inner', 'development', 'named-builds', `${NAMED_ID}.json`)],
    ])('rejects a set id that %s without writing a file', async (_label, id, file) => {
        const inner = path.join(dir, 'inner')
        await expect(createFileBuildStore(inner, 'development').createSet(id, '{}')).rejects.toThrow('not a plain path')
        expect(existsSync(path.join(dir, file))).toBe(false)
    })
})

describe('memory build store backing', () => {
    it('gives each store without a shared backing its own storage', async () => {
        const first = createMemoryBuildStore()
        const second = createMemoryBuildStore()
        await first.putBuild(ID, '{}')
        await first.bumpCounter('c', W, LIMIT)
        expect(await second.getBuild(ID)).toBeNull()
        expect(await counts(second, 'c', [W])).toStrictEqual([1])
    })
})

describe('file build store layout', () => {
    it('writes named builds to <dir>/<env>/named-builds/<id>.json', async () => {
        await createFileBuildStore(dir, 'preview').createNamed(NAMED_ID, '{"x":1}')
        expect(readFileSync(path.join(dir, 'preview', 'named-builds', `${NAMED_ID}.json`), 'utf8')).toBe('{"x":1}')
    })

    it('writes builds to <dir>/<env>/builds/<id>.json', async () => {
        await createFileBuildStore(dir, 'preview').putBuild(ID, '{"x":1}')
        expect(readFileSync(path.join(dir, 'preview', 'builds', `${ID}.json`), 'utf8')).toBe('{"x":1}')
    })

    const counterFile = () => JSON.parse(readFileSync(path.join(dir, 'development', 'rate-limit', 'c.json'), 'utf8'))

    it('stores the window and count in the counter file', async () => {
        await createFileBuildStore(dir, 'development').bumpCounter('c', W, LIMIT)
        expect(counterFile()).toStrictEqual({ windowStart: W, count: 1 })
    })

    it('leaves the counter file at the limit after a refused bump', async () => {
        const store = createFileBuildStore(dir, 'development')
        await counts(store, 'c', Array(LIMIT).fill(W))
        expect(await store.bumpCounter('c', W, LIMIT)).toBe('refused')
        expect(counterFile()).toStrictEqual({ windowStart: W, count: LIMIT })
    })

    it.each([
        ['leaves the directory', '../../../escaped'],
        ['stays inside but aliases another key', '../builds/aliased'],
    ])('rejects a client key that %s', async (_label, key) => {
        const inner = path.join(dir, 'inner')
        await expect(createFileBuildStore(inner, 'development').bumpCounter(key, W, LIMIT)).rejects.toThrow('not a plain path')
        expect(existsSync(path.join(dir, 'escaped.json'))).toBe(false)
        expect(existsSync(path.join(inner, 'development', 'builds', 'aliased.json'))).toBe(false)
    })

    it('rejects a client key of ../x without writing it', async () => {
        await expect(createFileBuildStore(dir, 'development').bumpCounter('../x', W, LIMIT)).rejects.toThrow('not a plain path')
        expect(existsSync(path.join(dir, 'development', 'x.json'))).toBe(false)
    })

    it.each([
        ['a build id', 'development', '../../../escaped'],
        ['an env', '..', 'escaped'],
    ])('rejects %s that leaves the directory', async (_label, env, id) => {
        const inner = path.join(dir, 'inner')
        await expect(createFileBuildStore(inner, env).putBuild(id, '{}')).rejects.toThrow('not a plain path')
        expect(existsSync(path.join(dir, 'escaped.json'))).toBe(false)
        expect(existsSync(path.join(dir, 'builds', 'escaped.json'))).toBe(false)
    })
})

describe('buildStoreFromEnv', () => {
    beforeEach(() => {
        blobFactory.create.mockReset()
        blobFactory.imported.mockReset()
        vi.resetModules()
    })

    it.each([
        ['unset', undefined],
        ['empty', ''],
    ])('uses BUILDS_LOCAL_DIR when BUILDS_STORE_ID is %s', async (_label, storeId) => {
        // Vitest keeps a vi.mock factory's result across vi.resetModules, so a new doMock factory is what
        // runs during the fresh import, and only if build-store imports the Blob module statically.
        vi.doMock('./blob-build-store', () => {
            blobFactory.imported()
            return { createBlobBuildStore: blobFactory.create }
        })
        const { buildStoreFromEnv: fresh } = await import('./build-store')
        const store = await fresh(processEnv({ BUILDS_STORE_ID: storeId, BUILDS_LOCAL_DIR: dir, VERCEL_ENV: 'preview' }))
        await store.putBuild(ID, '{}')
        expect(existsSync(path.join(dir, 'preview', 'builds', `${ID}.json`))).toBe(true)
        expect(blobFactory.imported).not.toHaveBeenCalled()
    })

    it.each([
        ['VERCEL_ENV unset', { VERCEL: '1' }],
        ['VERCEL_ENV empty', { VERCEL: '1', VERCEL_ENV: '' }],
    ])('rejects when VERCEL is set and %s, even with BUILDS_STORE_ID', async (_label, env) => {
        await expect(buildStoreFromEnv(processEnv({ ...env, BUILDS_STORE_ID: 'store_x', BUILDS_LOCAL_DIR: dir }))).rejects.toThrow('VERCEL is set but VERCEL_ENV is not')
        expect(blobFactory.create).not.toHaveBeenCalled()
    })

    it('uses the file store when VERCEL and VERCEL_ENV are both empty', async () => {
        const store = await buildStoreFromEnv(processEnv({ VERCEL: '', VERCEL_ENV: '', BUILDS_LOCAL_DIR: dir }))
        await store.putBuild(ID, '{}')
        expect(existsSync(path.join(dir, 'development', 'builds', `${ID}.json`))).toBe(true)
    })

    it.each([
        ['unset', {}],
        ['empty', { BUILDS_LOCAL_DIR: '' }],
    ])('uses the default directory when BUILDS_LOCAL_DIR is %s', async (_label, extra) => {
        const cwd = vi.spyOn(process, 'cwd').mockReturnValue(dir)
        try {
            const store = await buildStoreFromEnv(processEnv(extra))
            await store.putBuild(ID, '{}')
        } finally {
            cwd.mockRestore()
        }
        expect(existsSync(path.join(dir, BUILDS_LOCAL_DIR_DEFAULT, 'development', 'builds', `${ID}.json`))).toBe(true)
    })

    it.each([
        ['preview', 'preview'],
        ['production', 'production'],
        ['staging', 'development'],
    ])('creates the Blob store for VERCEL_ENV %s with env %s', async (vercelEnv, storage) => {
        const blobStore = createMemoryBuildStore()
        blobFactory.create.mockReturnValue(blobStore)
        expect(await buildStoreFromEnv(processEnv({ BUILDS_STORE_ID: 'store_x', VERCEL_ENV: vercelEnv }))).toBe(blobStore)
        expect(blobFactory.create).toHaveBeenCalledExactlyOnceWith('store_x', storage)
    })

    it('builds a fresh store for every explicit env', async () => {
        const env = processEnv({ BUILDS_LOCAL_DIR: dir })
        expect(await buildStoreFromEnv(env)).not.toBe(await buildStoreFromEnv(env))
    })

    describe('without an argument', () => {
        afterEach(() => {
            vi.unstubAllEnvs()
        })

        it('memoizes the store from process.env', async () => {
            vi.stubEnv('BUILDS_STORE_ID', 'store_x')
            blobFactory.create.mockImplementation(() => createMemoryBuildStore())
            const { buildStoreFromEnv: fresh } = await import('./build-store')
            expect(await fresh()).toBe(await fresh())
            expect(blobFactory.create).toHaveBeenCalledOnce()
        })

        it('does not memoize a failed import and tries again on the next call', async () => {
            vi.stubEnv('BUILDS_STORE_ID', 'store_x')
            vi.doMock('./blob-build-store', () => {
                throw new Error('blob import failed')
            })
            const { buildStoreFromEnv: fresh } = await import('./build-store')
            // Vitest wraps a throwing mock factory in its own error and keeps the thrown one as the cause.
            await expect(fresh()).rejects.toHaveProperty('cause.message', 'blob import failed')

            const working = createMemoryBuildStore()
            vi.doMock('./blob-build-store', () => ({ createBlobBuildStore: () => working }))
            expect(await fresh()).toBe(working)
        })
    })
})
