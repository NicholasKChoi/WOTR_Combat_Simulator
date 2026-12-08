import { describe, expect, it } from 'vitest'
import type { SimulateResponse } from '../../../lib/aoe4-build-order/api'
import type { BuildSet } from '../../../lib/aoe4-build-order/build-sets'
import { listBuilds } from '../../../lib/aoe4-build-order/builds'
import type { NamedBuild } from '../../../lib/aoe4-build-order/named-builds'
import { formatBuildOrderText } from '../../../lib/aoe4-build-order/parse-text'
import { entryLabel, namedEntry, type LibraryEntry } from './build-library'
import type { CompareRun } from './compare'
import { chartRunList, compareRunList, currentMember, openBuildSet, setRunMembers, type OpenMember, type SetOpenDeps, type SetOpenResult } from './set-open'
import type { SetRuns } from './use-set-runs'

const SET_ID = 'S'.repeat(22)
const [ID1, ID2, ID3] = ['a', 'b', 'c'].map((c) => c.repeat(22))
const [order] = listBuilds()

function namedBuild(id: string, name: string, durationSeconds = 600): NamedBuild {
    return { version: 1, id, buildOrder: { ...order, name }, durationSeconds, revision: 1, createdAt: '2026-12-01T08:00:00.000Z', updatedAt: '2026-12-01T08:00:00.000Z' }
}

function buildSet(members: string[]): BuildSet {
    return { version: 1, id: SET_ID, name: 'FC vs rush', members, revision: 1, createdAt: '2026-12-01T08:00:00.000Z', updatedAt: '2026-12-01T08:00:00.000Z' }
}

type SetReply = Awaited<ReturnType<SetOpenDeps['loadSet']>>
type MemberReply = Awaited<ReturnType<SetOpenDeps['loadMember']>>

interface Held<T> {
    id: string
    signal: AbortSignal
    resolve(value: T): void
}

async function settle(): Promise<void> {
    for (let i = 0; i < 10; i++) await Promise.resolve()
}

// Loaders that hold every reply until the test answers it.
function heldDeps(owned: { builds?: string[]; sets?: string[] } = {}) {
    const setCalls: Held<SetReply>[] = []
    const memberCalls: Held<MemberReply>[] = []
    const deps: SetOpenDeps = {
        loadSet: (id, signal) => new Promise((resolve) => setCalls.push({ id, signal, resolve })),
        loadMember: (id, signal) => new Promise((resolve) => memberCalls.push({ id, signal, resolve })),
        myBuildIds: new Set(owned.builds ?? []),
        mySetIds: new Set(owned.sets ?? []),
    }
    return { deps, setCalls, memberCalls }
}

const ok = (build: NamedBuild): MemberReply => ({ status: 'ok', build })

async function open(members: MemberReply[], owned: { builds?: string[]; sets?: string[] } = {}): Promise<SetOpenResult> {
    const ids = members.map((_, i) => [ID1, ID2, ID3][i])
    const held = heldDeps(owned)
    const opening = openBuildSet(SET_ID, held.deps, new AbortController().signal)
    held.setCalls[0].resolve({ ok: true, set: buildSet(ids) })
    await settle()
    held.memberCalls.forEach((call, i) => call.resolve(members[i]))
    return opening
}

function opened(result: SetOpenResult) {
    if (result.status !== 'ok') throw new Error(`expected an opened set, got ${result.status}`)
    return result.set
}

describe('openBuildSet', () => {
    it('starts every member request before any member reply resolves', async () => {
        const held = heldDeps()
        const opening = openBuildSet(SET_ID, held.deps, new AbortController().signal)
        held.setCalls[0].resolve({ ok: true, set: buildSet([ID1, ID2, ID3]) })
        await settle()
        expect(held.memberCalls.map((call) => call.id)).toEqual([ID1, ID2, ID3])
        held.memberCalls.forEach((call, i) => call.resolve(ok(namedBuild(call.id, `B${i + 1}`))))
        expect((await opening).status).toBe('ok')
    })

    it('keeps members in position order, marks a 404 or failed member unavailable, and makes the first loaded member active', async () => {
        const set = opened(await open([{ status: 'not-found' }, ok(namedBuild(ID2, 'Second')), { status: 'failed' }]))
        expect(set.members.map((member) => ('entry' in member ? member.entry.name : 'unavailable'))).toEqual(['unavailable', 'Second', 'unavailable'])
        expect(set.members.map((member) => member.position)).toEqual([1, 2, 3])
        expect(set.active).toBe(2)
    })

    it('adds a member in My builds as mine and any other as shared', async () => {
        const set = opened(await open([ok(namedBuild(ID1, 'Mine')), ok(namedBuild(ID2, 'Theirs'))], { builds: [ID1] }))
        expect(set.members.map((member) => ('entry' in member ? member.entry : null))).toEqual([
            namedEntry('mine', namedBuild(ID1, 'Mine')),
            namedEntry('shared', namedBuild(ID2, 'Theirs')),
        ])
    })

    it.each([
        ['in My sets', [SET_ID], 'FC vs rush'],
        ['not in My sets', [], 'FC vs rush (shared)'],
    ])('labels a set %s by its id ownership', async (_label, sets, label) => {
        const set = opened(await open([ok(namedBuild(ID1, 'One'))], { sets }))
        expect({ key: set.entry.key, id: set.entry.id, kind: set.entry.kind, label: entryLabel(set.entry, false) }).toEqual({ key: `set:${SET_ID}`, id: SET_ID, kind: 'set', label })
    })

    it.each([
        { label: 'a 404', reply: { ok: false, status: 404 } as SetReply, status: 'not-found' },
        { label: 'a network failure', reply: { ok: false, status: 'network' } as SetReply, status: 'failed' },
        { label: 'a 500', reply: { ok: false, status: 500 } as SetReply, status: 'failed' },
        { label: 'a body that did not parse', reply: { ok: false, status: 200 } as SetReply, status: 'failed' },
    ])('reports $label set load as $status', async ({ reply, status }) => {
        const held = heldDeps()
        const opening = openBuildSet(SET_ID, held.deps, new AbortController().signal)
        held.setCalls[0].resolve(reply)
        expect(await opening).toEqual({ status })
    })

    it.each([
        { label: 'every member fails', members: [{ status: 'not-found' }, { status: 'failed' }] as MemberReply[], status: 'failed' },
        { label: 'one member loads', members: [{ status: 'failed' }, ok(namedBuild(ID2, 'Only'))] as MemberReply[], status: 'ok' },
    ])('when $label the open is $status', async ({ members, status }) => {
        expect((await open(members)).status).toBe(status)
    })

    it('after an abort before the set reply resolves to the droppable result and requests no member', async () => {
        const held = heldDeps()
        const abort = new AbortController()
        const opening = openBuildSet(SET_ID, held.deps, abort.signal)
        abort.abort()
        held.setCalls[0].resolve({ ok: true, set: buildSet([ID1, ID2]) })
        await settle()
        expect(held.memberCalls).toEqual([])
        expect(await opening).toEqual({ status: 'aborted' })
    })

    it('after an abort while member replies are held resolves to the droppable result and aborts every member signal', async () => {
        const held = heldDeps()
        const abort = new AbortController()
        const opening = openBuildSet(SET_ID, held.deps, abort.signal)
        held.setCalls[0].resolve({ ok: true, set: buildSet([ID1, ID2]) })
        await settle()
        expect(held.memberCalls.map((call) => call.signal.aborted)).toEqual([false, false])
        abort.abort()
        held.memberCalls.forEach((call) => call.resolve(ok(namedBuild(call.id, 'Late'))))
        expect(await opening).toEqual({ status: 'aborted' })
        expect(held.memberCalls.map((call) => call.signal.aborted)).toEqual([true, true])
    })
})

const loaded = (position: 1 | 2 | 3, id: string, name: string, text: string, duration = '600'): OpenMember => ({
    position,
    entry: { key: `named:${id}`, kind: 'shared', name, id, loaded: { text, duration, revision: 1 } },
})
const unavailable = (position: 1 | 2 | 3): OpenMember => ({ position, unavailable: true })
const keyOf = (member: OpenMember) => ('entry' in member ? member.entry.key : '')

describe('setRunMembers', () => {
    it('lists every member but the active one with its loaded text, duration and position, and marks an unavailable one', () => {
        const members = [unavailable(1), loaded(2, ID2, 'Two', 'text two', '700'), loaded(3, ID3, 'Three', 'text three', '800')]
        expect(setRunMembers(members, 3)).toEqual([
            { position: 1, unavailable: true },
            { position: 2, name: 'Two', text: 'text two', durationSeconds: 700 },
        ])
    })

    it('takes a member saved since the open from the list, and never the active member', () => {
        const member = loaded(2, ID2, 'Two', 'text at open')
        const saved: LibraryEntry = { key: `named:${ID2}`, kind: 'mine', name: 'Two', id: ID2, loaded: { text: 'saved text', duration: '650', revision: 2 } }
        const members = [loaded(1, ID1, 'One', 'one'), member].map((m) => currentMember(m, [saved]))
        expect(setRunMembers(members, 1)).toEqual([{ position: 2, name: 'Two', text: 'saved text', durationSeconds: 650 }])
    })

    it('keeps the open version of a member whose listed entry holds no loaded version', () => {
        const member = loaded(2, ID2, 'Two', 'text at open')
        const reread: LibraryEntry = { key: `named:${ID2}`, kind: 'mine', name: 'Two', id: ID2, loaded: null }
        expect(currentMember(member, [reread])).toBe(member)
    })
})

describe('chartRunList', () => {
    const result = (name: string) => ({ name }) as unknown as SimulateResponse
    const members = [loaded(1, ID1, 'One', 'one'), loaded(2, ID2, 'Two', 'two'), loaded(3, ID3, 'Three', 'three')]
    const shownFrom = (member: OpenMember, name = 'Shown') => ({ selected: keyOf(member), name, result: result('shown') })
    const ok = (name: string) => ({ status: 'ok' as const, result: result(name) })

    it('with no set draws the shown result alone at position 1', () => {
        expect(chartRunList(null, { selected: 'template:T', name: 'T', result: result('shown') }, {})).toEqual({
            runs: [{ position: 1, name: 'T', result: result('shown') }],
            activePosition: 1,
        })
    })

    it('draws the active member shown result at its position with the other members ok runs, in position order', () => {
        const runs: SetRuns = { 1: ok('one'), 3: { status: 'running', result: null } }
        expect(chartRunList(members, shownFrom(members[1], 'Two (edited)'), runs)).toEqual({
            runs: [
                { position: 1, name: 'One', result: result('one') },
                { position: 2, name: 'Two (edited)', result: result('shown') },
            ],
            activePosition: 2,
        })
    })

    it('draws a shown result of the member just left at that member, once, and nothing at the new active member', () => {
        const runs: SetRuns = { 1: ok('one cached'), 3: ok('three') }
        const list = chartRunList(members, shownFrom(members[0]), runs)
        expect(list).toEqual({
            runs: [
                { position: 1, name: 'Shown', result: result('shown') },
                { position: 3, name: 'Three', result: result('three') },
            ],
            activePosition: 1,
        })
    })

    it('keeps a member position when an earlier member is unavailable', () => {
        const withGap = [unavailable(1), members[1], members[2]]
        const list = chartRunList(withGap, shownFrom(members[1]), { 1: { status: 'unavailable', result: null }, 3: ok('three') })
        expect(list.runs.map((run) => run.position)).toEqual([2, 3])
    })

    it.each([
        ['the shown result belongs to no member', { selected: 'template:T', name: 'T', result: result('shown') }],
        ['there is no shown result', null],
    ])('draws nothing when %s, even with other members ok', (_label, shown) => {
        expect(chartRunList(members, shown, { 2: ok('two'), 3: ok('three') }).runs).toEqual([])
    })
})

describe('compareRunList', () => {
    const sim = (durationSeconds: number, spent600: number) =>
        ({ durationSeconds, times: [0, 600], spent: { military: [0, spent600] }, ages: [], populationCapReachedAt: null }) as unknown as SimulateResponse
    const members = [loaded(1, ID1, 'One', 'one'), loaded(2, ID2, 'Two', 'two'), loaded(3, ID3, 'Three', 'three')]
    const shownFrom = (member: OpenMember, name = 'Shown') => ({ selected: keyOf(member), name, result: sim(900, 11) })
    const ok = (durationSeconds: number, spent600: number) => ({ status: 'ok' as const, result: sim(durationSeconds, spent600) })
    const military = (run: { numbers: CompareRun['numbers'] }) => run.numbers?.militarySpent[600]

    it('with no set gives the shown result alone at position 1, and nothing without a result', () => {
        const [only, ...rest] = compareRunList(null, 1, shownFrom(members[0], 'T'), 'current', {})
        expect(rest).toEqual([])
        expect(only).toMatchObject({ position: 1, name: 'T', status: 'ok', durationSeconds: 900 })
        expect(military(only)).toEqual({ value: 11 })
        expect(compareRunList(null, 1, null, 'current', {})).toEqual([])
    })

    it('takes the active member from the shown result and each other member from its set run, in position order', () => {
        const runs = compareRunList(members, 2, shownFrom(members[1], 'Two (edited)'), 'current', { 1: ok(700, 5), 3: ok(1200, 7) })
        expect(runs.map((run) => [run.position, run.name, run.status, run.durationSeconds])).toEqual([
            [1, 'One', 'ok', 700],
            [2, 'Two (edited)', 'ok', 900],
            [3, 'Three', 'ok', 1200],
        ])
        expect(runs.map(military)).toEqual([{ value: 5 }, { value: 11 }, { value: 7 }])
    })

    it('keeps the shown result of the active member as last good while the input is invalid, rejected or failed', () => {
        for (const status of ['invalid', 'rejected', 'failed', 'updating'] as const) {
            const run = compareRunList(members, 1, shownFrom(members[0]), status, {})[0]
            expect(run).toMatchObject({ status: 'ok', durationSeconds: 900 })
        }
    })

    it('does not give the new active member the shown result of the member just left', () => {
        const runs = compareRunList(members, 2, shownFrom(members[0]), 'running', { 1: ok(700, 5) })
        expect(runs[1]).toEqual({ position: 2, name: 'Two', numbers: null, status: 'running', durationSeconds: null })
        expect(military(runs[0])).toEqual({ value: 5 })
    })

    it.each([
        ['invalid', 'failed'],
        ['rejected', 'failed'],
        ['failed', 'failed'],
        ['running', 'running'],
        ['loading', 'running'],
        ['updating', 'running'],
    ] as const)('gives an active member with no result of its own the status %s -> %s', (autoStatus, expected) => {
        expect(compareRunList(members, 1, null, autoStatus, {})[0].status).toBe(expected)
    })

    it('keeps each position when an earlier member is unavailable, and marks it unavailable', () => {
        const runs = compareRunList([unavailable(1), members[1], members[2]], 2, shownFrom(members[1]), 'current', { 1: { status: 'unavailable', result: null }, 3: ok(1200, 7) })
        expect(runs.map((run) => [run.position, run.status])).toEqual([[1, 'unavailable'], [2, 'ok'], [3, 'ok']])
        expect(runs[0]).toMatchObject({ numbers: null, durationSeconds: null })
    })

    it.each([
        ['running', 'running'],
        ['failed', 'failed'],
        ['unavailable', 'unavailable'],
    ] as const)('takes a non-active member status %s from its set run', (setStatus, expected) => {
        const runs = compareRunList(members, 1, shownFrom(members[0]), 'current', { 2: { status: setStatus, result: null } })
        expect(runs[1]).toMatchObject({ position: 2, status: expected, numbers: null })
    })

    it('reads a non-active member whose set run is ok but holds no result as running', () => {
        expect(compareRunList(members, 1, shownFrom(members[0]), 'current', { 2: { status: 'ok', result: null } })[1]).toMatchObject({ status: 'running', numbers: null })
    })

    it('reads a non-active member with no set run yet as running', () => {
        expect(compareRunList(members, 1, shownFrom(members[0]), 'current', {})[2].status).toBe('running')
    })
})

describe('openBuildSet with a preferred active member', () => {
    async function openPreferring(preferred: string | undefined, members: MemberReply[]): Promise<number> {
        const held = heldDeps()
        const opening = openBuildSet(SET_ID, held.deps, new AbortController().signal, preferred)
        held.setCalls[0].resolve({ ok: true, set: buildSet(members.map((_, i) => [ID1, ID2, ID3][i])) })
        await settle()
        held.memberCalls.forEach((call, i) => call.resolve(members[i]))
        return opened(await opening).active
    }

    const all = [ok(namedBuild(ID1, 'One')), ok(namedBuild(ID2, 'Two')), ok(namedBuild(ID3, 'Three'))]

    it('makes the preferred member active when it loaded', async () => {
        expect(await openPreferring(ID3, all)).toBe(3)
    })

    it.each([
        { label: 'failed to load', preferred: ID2, members: [all[0], { status: 'failed' } as MemberReply, all[2]] },
        { label: 'is not among the members', preferred: 'z'.repeat(22), members: all },
        { label: 'is not given', preferred: undefined, members: [{ status: 'not-found' } as MemberReply, all[1], all[2]] },
    ])('makes the first loaded member active when the preferred one $label', async ({ preferred, members }) => {
        expect(await openPreferring(preferred, members)).toBe(members[0].status === 'ok' ? 1 : 2)
    })

    it('returns the record it opened, so the caller holds every member id and the revision', async () => {
        const held = heldDeps()
        const opening = openBuildSet(SET_ID, held.deps, new AbortController().signal)
        held.setCalls[0].resolve({ ok: true, set: { ...buildSet([ID1, ID2]), revision: 4 } })
        await settle()
        held.memberCalls[0].resolve(ok(namedBuild(ID1, 'One')))
        held.memberCalls[1].resolve({ status: 'not-found' })
        const set = opened(await opening)
        expect({ members: set.record.members, revision: set.record.revision }).toEqual({ members: [ID1, ID2], revision: 4 })
    })
})
