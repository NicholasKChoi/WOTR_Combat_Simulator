import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import type { LibraryEntry, LibraryEntryKind } from './build-library'
import { canSaveSet, disabledOptionIds, memberOptions, NO_PICK, sameMembers, SetForm, setRequest, type MemberOption } from './set-form'

const [A, B, C] = ['a', 'b', 'c'].map((c) => c.repeat(22))

function entry(kind: LibraryEntryKind, name: string, id: string | null): LibraryEntry {
    return { key: `${kind}:${name}`, kind, name, id, loaded: null }
}

describe('setRequest', () => {
    it('trims the name', () => {
        expect(setRequest('  Rush vs boom  ', [A]).name).toBe('Rush vs boom')
    })

    it('keeps the picks in slot order and leaves out a None, so slot 3 follows an empty slot 2 without an empty id', () => {
        expect(setRequest('Set', [A, NO_PICK, C]).members).toEqual([A, C])
    })
})

describe('canSaveSet', () => {
    it.each<[string, string, string[], boolean, boolean]>([
        ['an empty name', '', [A], false, false],
        ['a whitespace-only name', '  \t ', [A], false, false],
        ['a trimmed name of 101 characters', ` ${'a'.repeat(101)} `, [A], false, false],
        ['no pick in slot 1', 'Set', [NO_PICK, B], false, false],
        ['the same id in two slots', 'Set', [A, B, A], false, false],
        ['a save in flight', 'Set', [A], true, false],
        ['a 100-character name with one member', 'a'.repeat(100), [A], false, true],
        ['a padded 100-character name', ` ${'a'.repeat(100)} `, [A], false, true],
        ['three distinct members', 'Set', [A, B, C], false, true],
    ])('for %s is %s', (_label, name, picks, saving, enabled) => {
        expect(canSaveSet(name, picks, saving)).toBe(enabled)
    })
})

describe('disabledOptionIds', () => {
    it('disables each pick for every other slot and never for the slot that holds it', () => {
        const picks = [A, B, NO_PICK]
        expect([...disabledOptionIds(picks, 0)]).toEqual([B])
        expect([...disabledOptionIds(picks, 1)]).toEqual([A])
        expect([...disabledOptionIds(picks, 2)].sort()).toEqual([A, B])
    })
})

describe('sameMembers', () => {
    it.each<[string, string[], string[], boolean]>([
        ['the same ids in the same order', [A, B], [A, B], true],
        ['the same ids in another order', [A, B], [B, A], false],
        ['a removed member', [A, B], [A], false],
        ['an added member', [A], [A, B], false],
    ])('is %s: %s', (_label, left, right, same) => {
        expect(sameMembers(left, right)).toBe(same)
    })
})

describe('memberOptions', () => {
    const entries = [
        entry('template', 'Template', null),
        entry('shared', 'Theirs', B),
        entry('link', 'Linked', 'LINK'),
        entry('set', 'A set', 'SET'),
        entry('mine', 'Mine', A),
        entry('shared', 'Mine again', A),
        entry('mine', 'No id yet', null),
    ]

    it('offers named builds only, My builds first, one option per id, labelled as the select labels them', () => {
        expect(memberOptions(entries, [])).toEqual<MemberOption[]>([
            { id: A, label: 'Mine' },
            { id: B, label: 'Theirs (shared)' },
        ])
    })

    it('adds each current member the list lacks, by its name when known and as an unavailable build otherwise, and none already listed', () => {
        const options = memberOptions(entries, [
            { id: A, name: 'Renamed elsewhere' },
            { id: C, name: 'Gone but named' },
            { id: 'd'.repeat(22), name: null },
        ])
        expect(options.map((option) => option.label)).toEqual(['Mine', 'Theirs (shared)', 'Gone but named', 'Unavailable build'])
        expect(options.map((option) => option.id)).toEqual([A, B, C, 'd'.repeat(22)])
    })
})

describe('SetForm', () => {
    const options: MemberOption[] = [
        { id: A, label: 'Mine' },
        { id: B, label: 'Theirs (shared)' },
        { id: C, label: 'Unavailable build' },
    ]

    function render(props: { kind?: 'new' | 'edit'; initialName?: string; initialPicks?: string[]; options?: MemberOption[]; busy?: boolean; error?: string | null }): string {
        return renderToStaticMarkup(
            createElement(SetForm, {
                kind: props.kind ?? 'new',
                initialName: props.initialName ?? '',
                initialPicks: props.initialPicks ?? [],
                options: props.options ?? options,
                busy: props.busy ?? false,
                error: props.error ?? null,
                onSubmit: () => {},
                onCancel: () => {},
            }),
        )
    }

    const tag = (html: string, testId: string) => new RegExp(`<[a-z]+[^>]*data-testid="${testId}"[^>]*>`).exec(html)?.[0]
    const selectedOption = (html: string, slot: number) => {
        const select = new RegExp(`<select[^>]*data-testid="set-member-${slot}"[^>]*>(.*?)</select>`).exec(html)?.[1] ?? ''
        return /<option[^>]*selected=""[^>]*value="([^"]*)"|<option[^>]*value="([^"]*)"[^>]*selected=""/.exec(select)?.slice(1).find((v) => v !== undefined)
    }

    it('renders the group, name, three member selects, Save and the error line in DOM order, Save then Cancel last among the controls', () => {
        const html = render({ error: 'Nope' })
        expect(tag(html, 'set-form')).toContain('role="group"')
        for (const id of ['set-name', 'set-member-1', 'set-member-2', 'set-member-3', 'set-save', 'set-form-error']) expect(tag(html, id), id).toBeDefined()
        const order = ['set-name', 'set-member-1', 'set-member-2', 'set-member-3', 'set-save', 'set-cancel'].map((id) => html.indexOf(`data-testid="${id}"`))
        expect(order).toEqual([...order].sort((a, b) => a - b))
        expect(order.every((at) => at >= 0)).toBe(true)
        expect(html).toContain('Nope')
        expect(render({})).not.toContain('data-testid="set-form-error"')
    })

    it('starts a new form with Save disabled and no pick in any slot, offering None in slots 2 and 3', () => {
        const html = render({})
        expect(tag(html, 'set-save')).toContain('disabled=""')
        expect([1, 2, 3].map((slot) => selectedOption(html, slot))).toEqual(['', '', ''])
        expect(html.match(/>None</g)).toHaveLength(2)
    })

    it('prefills an Edit form with the name and each current member selected in its slot, including one only the current-member rule offers, and enables Save', () => {
        const html = render({ kind: 'edit', initialName: 'Rush vs boom', initialPicks: [A, C], options })
        expect(tag(html, 'set-name')).toContain('value="Rush vs boom"')
        expect([1, 2, 3].map((slot) => selectedOption(html, slot))).toEqual([A, C, ''])
        expect(tag(html, 'set-save')).not.toContain('disabled')
    })

    it('disables an option picked in another slot and never the slot that holds it', () => {
        const html = render({ initialPicks: [A, NO_PICK, B] })
        const optionsOf = (slot: number) => new RegExp(`<select[^>]*data-testid="set-member-${slot}"[^>]*>(.*?)</select>`).exec(html)![1]
        const disabledIn = (slot: number) => [...optionsOf(slot).matchAll(/<option([^>]*)>/g)].filter((m) => m[1].includes('disabled')).map((m) => /value="([^"]*)"/.exec(m[1])![1])
        expect([disabledIn(1), disabledIn(2), disabledIn(3)]).toEqual([[B], [A, B], [A]])
    })

    it('disables Save while a request is in flight even for valid input', () => {
        expect(tag(render({ kind: 'edit', initialName: 'Set', initialPicks: [A], busy: true }), 'set-save')).toContain('disabled=""')
    })

    it('says there is no build to offer when the options are empty', () => {
        expect(render({ options: [] })).toContain('data-testid="set-form-empty"')
        expect(render({})).not.toContain('data-testid="set-form-empty"')
    })
})
