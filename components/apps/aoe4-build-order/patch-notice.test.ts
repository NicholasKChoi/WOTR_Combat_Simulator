import { describe, expect, it } from 'vitest'
import { listBuilds } from '../../../lib/aoe4-build-order/builds'
import type { NamedBuild } from '../../../lib/aoe4-build-order/named-builds'
import { namedEntry, savedMineEntry, templateEntries, type LibraryEntry } from './build-library'
import { olderPatchSaves, openedSaves, type PatchedSave } from './patch-notice'
import { currentMember, memberEntry, type OpenMember } from './set-open'

const CURRENT = '17.1.12388'
const OLD = '17.0.12182'
const [order] = listBuilds()

describe('olderPatchSaves', () => {
    it.each([
        { label: 'a lower patch', saves: [{ label: 'A', dataPatch: '17.0.12182' }], expected: ['A'] },
        { label: 'a higher patch', saves: [{ label: 'A', dataPatch: '18.0.1' }], expected: ['A'] },
        { label: 'an equal patch', saves: [{ label: 'A', dataPatch: CURRENT }], expected: [] },
        { label: 'an absent patch', saves: [{ label: 'A' }], expected: [] },
        { label: 'an empty list', saves: [], expected: [] },
        {
            label: 'a mixed list, kept in input order and not de-duplicated',
            saves: [
                { label: 'Z', dataPatch: '18.0.1' },
                { label: 'none' },
                { label: 'same', dataPatch: CURRENT },
                { label: 'A', dataPatch: OLD },
                { label: 'Z', dataPatch: '18.0.1' },
            ],
            expected: ['Z', 'A', 'Z'],
        },
    ])('with $label includes $expected', ({ saves, expected }) => {
        expect(olderPatchSaves(CURRENT, saves).map((save) => save.label)).toEqual(expected)
    })

    it('returns the saves themselves, with their recorded patch', () => {
        const save: PatchedSave = { label: 'A', dataPatch: OLD }
        expect(olderPatchSaves(CURRENT, [save])).toEqual([save])
    })
})

function named(id: string, name: string, dataPatch?: string): NamedBuild {
    return { version: 1, id, buildOrder: { ...order, name }, durationSeconds: 600, revision: 1, createdAt: '2026-12-01T08:00:00.000Z', updatedAt: '2026-12-01T08:00:00.000Z', dataPatch }
}

const [ID1, ID2, ID3] = ['a', 'b', 'c'].map((c) => c.repeat(22))

describe('openedSaves', () => {
    it('lists the selected entry with its loaded patch when no set is open', () => {
        const entry = namedEntry('mine', named(ID1, 'Mine', OLD))
        expect(openedSaves(entry, null)).toEqual([{ label: 'Mine', dataPatch: OLD }])
    })

    it.each([
        { label: 'a template', entry: templateEntries([{ name: 'T', text: 'start -> sheep' }])[0], name: 'T' },
        { label: 'an entry with no loaded version', entry: { key: 'named:x', kind: 'mine', name: 'Unopened', id: ID1, loaded: null } satisfies LibraryEntry, name: 'Unopened' },
        { label: 'a build with no recorded patch', entry: namedEntry('mine', named(ID1, 'Old', undefined)), name: 'Old' },
    ])('gives no patch for $label', ({ entry, name }) => {
        expect(openedSaves(entry, null)).toEqual([{ label: name, dataPatch: undefined }])
    })

    it('lists nothing when nothing is selected and no set is open', () => {
        expect(openedSaves(undefined, null)).toEqual([])
    })

    const members: OpenMember[] = [
        { position: 1, entry: memberEntry(named(ID1, 'First', OLD), new Set()) },
        { position: 2, unavailable: true },
        { position: 3, entry: memberEntry(named(ID3, 'Third', CURRENT), new Set()) },
    ]

    it('lists the set first, then each loaded member in member order, skipping an unavailable member', () => {
        const saves = openedSaves(templateEntries([{ name: 'T', text: 'x' }])[0], { name: 'The set', dataPatch: OLD, members })
        expect(saves).toEqual([
            { label: 'The set', dataPatch: OLD },
            { label: 'First', dataPatch: OLD },
            { label: 'Third', dataPatch: CURRENT },
        ])
    })

    it('lists the set with no patch when the set record has none', () => {
        expect(openedSaves(undefined, { name: 'Old set', members })[0]).toEqual({ label: 'Old set', dataPatch: undefined })
    })

    it('reports a re-saved member with its new patch, as currentMember returns it', () => {
        const resaved = savedMineEntry(ID1, 'First', { text: 'start -> sheep', duration: '600' }, 2, CURRENT)
        const current = members.map((member) => currentMember(member, [resaved]))
        expect(members[0]).toHaveProperty('entry.loaded.dataPatch', OLD)
        expect(openedSaves(undefined, { name: 'The set', dataPatch: OLD, members: current }).map((save) => save.dataPatch)).toEqual([OLD, CURRENT, CURRENT])
    })

    it('does not depend on a selected entry once a set is open', () => {
        const a = openedSaves(namedEntry('mine', named(ID2, 'Other', OLD)), { name: 'S', dataPatch: OLD, members })
        const b = openedSaves(undefined, { name: 'S', dataPatch: OLD, members })
        expect(a).toEqual(b)
    })
})
