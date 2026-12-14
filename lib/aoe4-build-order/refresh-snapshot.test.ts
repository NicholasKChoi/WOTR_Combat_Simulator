import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { refreshSnapshot } from '../../data/aoe4-build-order/refresh-snapshot.mjs'
import { KINDS, REPO, unknownCostKeys } from '../../data/aoe4-build-order/snapshot-source.mjs'

type Entry = { id: string; civs: string[]; costs?: Record<string, number> }

const SHA = 'a'.repeat(40)
const PATCH = '17.1.12388'
const PATCH_SOURCE = 'https://example.com/patch'
const ARGS = [SHA, PATCH, PATCH_SOURCE]
const ALLOWED_KEYS = ['food', 'wood', 'gold', 'stone', 'total', 'popcap', 'time']
const COSTS = Object.fromEntries(ALLOWED_KEYS.map((key) => [key, 1]))

const entry = (id: string, costs: Record<string, number> = COSTS, civs = ['en']): Entry => ({ id, civs, costs })
const makeKinds = (): Record<string, Entry[]> => ({
    units: [entry('b'), entry('a')],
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
    let out: string
    beforeEach(() => {
        dir = mkdtempSync(join(tmpdir(), 'refresh-snapshot-'))
        out = join(dir, 'english.json')
        writeFileSync(out, 'previous contents\n')
    })
    afterEach(() => rmSync(dir, { recursive: true, force: true }))

    it('refuses an unknown cost key on an English entry with one line per hit and leaves the file untouched', async () => {
        const kinds = makeKinds()
        kinds.units = [entry('b'), entry('a', { ...COSTS, oliveoil: 5 })]
        kinds.buildings = [entry('house', { ...COSTS, oliveoil: 5, extra: 2 })]
        const { impl } = fakeFetch(kinds)
        const result = await refreshSnapshot(ARGS, impl, out)
        expect(result.code).toBe(1)
        expect(result.stdout).toEqual([])
        expect(result.stderr).toEqual([
            'unknown cost key oliveoil on units a',
            'unknown cost key oliveoil on buildings house',
            'unknown cost key extra on buildings house',
        ])
        expect(readFileSync(out, 'utf8')).toBe('previous contents\n')
    })

    it('writes the English entries in upstream order when only allowed keys are present', async () => {
        const kinds = makeKinds()
        kinds.units = [entry('b'), entry('fr-only', COSTS, ['fr']), entry('a')]
        const { impl } = fakeFetch(kinds)
        const result = await refreshSnapshot(ARGS, impl, out)
        expect(result.code).toBe(0)
        expect(result.stderr).toEqual([])
        expect(result.stdout).toEqual([`wrote ${out}: 2 units, 1 buildings, 1 technologies, 1 upgrades`])
        expect(readFileSync(out, 'utf8')).not.toBe('previous contents\n')
        const written = JSON.parse(readFileSync(out, 'utf8'))
        expect(written.source).toMatchObject({ repo: REPO, commit: SHA, patch: PATCH, patchSource: PATCH_SOURCE })
        expect(written.units.map((e: Entry) => e.id)).toEqual(['b', 'a'])
        expect(written.buildings.map((e: Entry) => e.id)).toEqual(['house'])
    })

    it('does not refuse an extra cost key on an entry of another civ', async () => {
        const kinds = makeKinds()
        kinds.units = [entry('b'), entry('fr-only', { ...COSTS, oliveoil: 5 }, ['fr'])]
        const { impl } = fakeFetch(kinds)
        const result = await refreshSnapshot(ARGS, impl, out)
        expect(result.code).toBe(0)
        expect(JSON.parse(readFileSync(out, 'utf8')).units.map((e: Entry) => e.id)).toEqual(['b'])
    })

    it.each([
        ['a short sha', ['abc', PATCH, PATCH_SOURCE]],
        ['a missing patch', [SHA, '', PATCH_SOURCE]],
        ['a non-http patch source', [SHA, PATCH, 'ftp://patch']],
        ['no arguments', []],
    ])('returns the usage line without fetching or writing for %s', async (_name, args) => {
        const { impl, urls } = fakeFetch(makeKinds())
        const result = await refreshSnapshot(args, impl, out)
        expect(result.code).toBe(1)
        expect(result.stderr).toEqual(['usage: refresh-snapshot.mjs <40-char commit sha> <patch> <patch-source-url>'])
        expect(urls).toEqual([])
        expect(readFileSync(out, 'utf8')).toBe('previous contents\n')
    })
})
