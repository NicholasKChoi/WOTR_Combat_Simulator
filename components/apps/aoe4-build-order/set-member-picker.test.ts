import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { SAVED_NAME_MAX_CHARS } from '../../../lib/aoe4-build-order/saved-builds'
import { memberLabel, type RunPosition } from './chart-rows'
import { SetMemberPicker, type PickerMember } from './set-member-picker'

function render(members: PickerMember[] | null, active: RunPosition = 1, disabled = false): string {
    return renderToStaticMarkup(createElement(SetMemberPicker, { members, active, disabled, onSwitch: () => {} }))
}

const options = (markup: string) =>
    [...markup.matchAll(/<option([^>]*data-testid="set-member"[^>]*)>(.*?)<\/option>/g)].map(([, attrs, text]) => ({
        position: attrs.match(/data-position="([^"]+)"/)?.[1],
        selected: / selected=""/.test(attrs),
        disabled: / disabled=""/.test(attrs),
        text,
    }))

const selectTag = (markup: string) => markup.match(/<select[^>]*>/)?.[0] ?? ''

const MEMBERS: PickerMember[] = [
    { position: 1, name: 'Boom' },
    { position: 2, name: null },
    { position: 3, name: 'Rush' },
]

const cueOf = (position: RunPosition) => memberLabel(position, 'x').slice(`${position}. `.length, -' x'.length)

describe('memberLabel', () => {
    it('starts with the position, carries a cue that differs per position, and ends with the name', () => {
        const cues = ([1, 2, 3] as const).map(cueOf)
        expect(new Set(cues).size).toBe(3)
        for (const cue of cues) expect(cue).not.toMatch(/[A-Za-z0-9]/)
        expect(memberLabel(2, 'Boom')).toBe(`2. ${cueOf(2)} Boom`)
    })

    it('reads unavailable for a member without a name', () => {
        expect(memberLabel(3, null)).toBe(`3. ${cueOf(3)} unavailable`)
    })

    it('keeps the whole name of a longest-allowed name', () => {
        const name = 'a'.padEnd(SAVED_NAME_MAX_CHARS, ' long name')
        expect(memberLabel(1, name).endsWith(` ${name}`)).toBe(true)
    })
})

describe('SetMemberPicker markup', () => {
    it('renders a select with one option per member in position order, the active one selected, an unavailable one disabled', () => {
        const markup = render(MEMBERS, 3)
        expect(markup).not.toContain('<button')
        expect(selectTag(markup)).toContain('data-testid="set-member-picker"')
        expect(options(markup)).toEqual([
            { position: '1', selected: false, disabled: false, text: memberLabel(1, 'Boom') },
            { position: '2', selected: false, disabled: true, text: `2. ${cueOf(2)} unavailable` },
            { position: '3', selected: true, disabled: false, text: memberLabel(3, 'Rush') },
        ])
    })

    it('labels the select Set member and titles it with the active member label', () => {
        const markup = render(MEMBERS, 3)
        expect(markup).toMatch(/<label for="set-member-select">Set member<\/label>/)
        expect(selectTag(markup)).toContain('id="set-member-select"')
        expect(selectTag(markup)).toContain(`title="${memberLabel(3, 'Rush')}"`)
    })

    it('disables the select while a load is in flight', () => {
        expect(selectTag(render(MEMBERS, 1, true))).toContain(' disabled=""')
        expect(selectTag(render(MEMBERS, 1, false))).not.toContain(' disabled=""')
    })

    it('renders nothing without a set', () => {
        expect(render(null)).toBe('')
    })
})
