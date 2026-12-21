import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { refreshSnapshot } from '../../data/aoe4-build-order/refresh-snapshot.mjs'
import { CIV_CODES, KINDS, REPO, unknownCostKeys } from '../../data/aoe4-build-order/snapshot-source.mjs'

type Entry = { id: string; civs: string[]; costs?: Record<string, number> }

const SHA = 'a'.repeat(40)
const PATCH = '17.1.12388'
const PATCH_SOURCE = 'https://example.com/patch'
const ARGS = [SHA, PATCH, PATCH_SOURCE]
const ALLOWED_KEYS = ['food', 'wood', 'gold', 'stone', 'total', 'popcap', 'time']
const COSTS = Object.fromEntries(ALLOWED_KEYS.map((key) => [key, 1]))

const entry = (id: string, costs: Record<string, number> = COSTS, civs = ['en']): Entry => ({ id, civs, costs })
const makeKinds = (): Record<string, Entry[]> => ({
    units: [entry('b'), entry('a'), entry('ab-unit', COSTS, ['ab'])],
    buildings: [entry('house')],
    technologies: [entry('t1')],
    upgrades: [entry('u1')],
})

function fakeFetch(kinds: Record<string, Entry[]>) {
    const urls: string[] = []
    const impl = async (url: string) => {
        urls.push(url)
        const ok = (body: unknown) => ({ ok: true, status: 200, json: async () => body })
        if (url.includes('/commits/')) {
            return ok({ commit: { committer: { date: '2026-01-01T00:00:00Z' } } })
        }
        const kind = KINDS.find((k: string) => url.endsWith(`/${k}/all.json`)) as string
        return ok({ data: kinds[kind] })
    }
    return { impl: impl as unknown as typeof fetch, urls }
}

describe('unknownCostKeys', () => {
    const snapshotLike = (overrides: Record<string, Entry[]> = {}) => ({
        units: [],
        buildings: [],
        technologies: [],
        upgrades: [],
        ...overrides,
    })

    it('is empty when entries use only allowed keys, or have no costs object', () => {
        expect(unknownCostKeys(snapshotLike({ units: [entry('a'), { id: 'b', civs: ['en'] }] }))).toEqual([])
    })

    it.each(ALLOWED_KEYS)('does not treat %s as unknown', (key) => {
        expect(unknownCostKeys(snapshotLike({ units: [entry('a', { [key]: 1 })] }))).toEqual([])
    })

    it('lists one hit per extra key, ordered by kind, then entry, then key, without deduplicating across entries', () => {
        const result = unknownCostKeys(
            snapshotLike({
                upgrades: [entry('u1', { zeta: 1 })],
                units: [entry('b', { oliveoil: 1 }), entry('a', { beta: 1, alpha: 1 })],
                technologies: [entry('t1', { oliveoil: 1 })],
            }),
        )
        expect(result).toEqual([
            { kind: 'units', id: 'b', key: 'oliveoil' },
            { kind: 'units', id: 'a', key: 'beta' },
            { kind: 'units', id: 'a', key: 'alpha' },
            { kind: 'technologies', id: 't1', key: 'oliveoil' },
            { kind: 'upgrades', id: 'u1', key: 'zeta' },
        ])
    })
})

describe('refreshSnapshot', () => {
    let dir: string
    const file = (civ: string) => join(dir, `${civ}.json`)
    const read = (civ: string) => readFileSync(file(civ), 'utf8')
    const written = (civ: string) => JSON.parse(read(civ))
    const ids = (civ: string, kind: string) => written(civ)[kind].map((e: Entry) => e.id)
    const run = (kinds: Record<string, Entry[]>, args = ARGS) => refreshSnapshot(args, fakeFetch(kinds).impl, dir)
    const untouched = () => Object.keys(CIV_CODES).forEach((civ) => expect(read(civ), civ).toBe('previous contents\n'))

    beforeEach(() => {
        dir = mkdtempSync(join(tmpdir(), 'refresh-snapshot-'))
        Object.keys(CIV_CODES).forEach((civ) => writeFileSync(file(civ), 'previous contents\n'))
    })
    afterEach(() => rmSync(dir, { recursive: true, force: true }))

    it('writes one file per civ with its entries in upstream order and one shared source block', async () => {
        const kinds = makeKinds()
        kinds.units = [entry('b'), entry('fr-only', COSTS, ['fr']), entry('ab-1', COSTS, ['ab']), entry('both', COSTS, ['en', 'ab']), entry('a')]
        const result = await run(kinds)
        expect(result.code).toBe(0)
        expect(result.stderr).toEqual([])
        expect(ids('english', 'units')).toEqual(['b', 'both', 'a'])
        expect(ids('abbasid', 'units')).toEqual(['ab-1', 'both'])
        expect(written('english').source).toMatchObject({ repo: REPO, commit: SHA, patch: PATCH, patchSource: PATCH_SOURCE })
        expect(written('abbasid').source).toEqual(written('english').source)
        expect(result.stdout).toEqual([
            `wrote ${file('english')}: 3 units, 1 buildings, 1 technologies, 1 upgrades`,
            `wrote ${file('abbasid')}: 2 units, 0 buildings, 0 technologies, 0 upgrades`,
        ])
    })

    it('refuses an unknown cost key with one line per hit naming the civ, and writes no file', async () => {
        const kinds = makeKinds()
        kinds.units = [entry('b'), entry('a', { ...COSTS, oliveoil: 5 }), entry('ab-unit', COSTS, ['ab'])]
        kinds.buildings = [entry('house', { ...COSTS, oliveoil: 5, extra: 2 })]
        const result = await run(kinds)
        expect(result.code).toBe(1)
        expect(result.stdout).toEqual([])
        expect(result.stderr).toEqual([
            'unknown cost key oliveoil on english units a',
            'unknown cost key oliveoil on english buildings house',
            'unknown cost key extra on english buildings house',
        ])
        untouched()
    })

    it('refuses an unknown cost key on an Abbasid-only entry and leaves English untouched', async () => {
        const kinds = makeKinds()
        kinds.units = [entry('b'), entry('ab-unit', { ...COSTS, oliveoil: 5 }, ['ab'])]
        const result = await run(kinds)
        expect(result.code).toBe(1)
        expect(result.stderr).toEqual(['unknown cost key oliveoil on abbasid units ab-unit'])
        untouched()
    })

    it('names both civs for an unknown cost key on an entry that carries both codes', async () => {
        const kinds = makeKinds()
        kinds.units = [entry('both', { ...COSTS, oliveoil: 5 }, ['en', 'ab'])]
        const result = await run(kinds)
        expect(result.code).toBe(1)
        expect(result.stderr).toEqual([
            'unknown cost key oliveoil on english units both',
            'unknown cost key oliveoil on abbasid units both',
        ])
        untouched()
    })

    it('does not refuse an extra cost key on an entry of a civ with no file', async () => {
        const kinds = makeKinds()
        kinds.units = [entry('b'), entry('ab-unit', COSTS, ['ab']), entry('fr-only', { ...COSTS, oliveoil: 5 }, ['fr'])]
        const result = await run(kinds)
        expect(result.code).toBe(0)
        expect(ids('english', 'units')).toEqual(['b'])
    })

    it.each([
        ['English', 'en', 'ab'],
        ['Abbasid', 'ab', 'en'],
    ])('refuses a civ with no entries when only %s has some, and writes nothing', async (_name, kept, emptied) => {
        const kinds = { units: [entry('x', COSTS, [kept])], buildings: [], technologies: [], upgrades: [] }
        const result = await run(kinds)
        expect(result.code).toBe(1)
        expect(result.stdout).toEqual([])
        expect(result.stderr).toEqual([`no entries for civ "${emptied}"`])
        untouched()
    })

    it.each([
        ['a short sha', ['abc', PATCH, PATCH_SOURCE]],
        ['a missing patch', [SHA, '', PATCH_SOURCE]],
        ['a non-http patch source', [SHA, PATCH, 'ftp://patch']],
        ['no arguments', []],
    ])('returns the usage line without fetching or writing for %s', async (_name, args) => {
        const { impl, urls } = fakeFetch(makeKinds())
        const result = await refreshSnapshot(args, impl, dir)
        expect(result.code).toBe(1)
        expect(result.stderr).toEqual(['usage: refresh-snapshot.mjs <40-char commit sha> <patch> <patch-source-url>'])
        expect(urls).toEqual([])
        untouched()
    })

    it('overwrites an existing file whole instead of merging', async () => {
        writeFileSync(file('abbasid'), JSON.stringify({ source: {}, units: [{ id: 'stale', civs: ['ab'] }], buildings: [], technologies: [], upgrades: [] }))
        const result = await run(makeKinds())
        expect(result.code).toBe(0)
        expect(ids('abbasid', 'units')).toEqual(['ab-unit'])
    })
})
