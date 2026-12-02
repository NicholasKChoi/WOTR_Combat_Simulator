import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import type { RunPosition } from './chart-rows'
import { SetMemberPicker, type PickerMember } from './set-member-picker'

function render(members: PickerMember[] | null, active: RunPosition = 1, disabled = false): string {
    return renderToStaticMarkup(createElement(SetMemberPicker, { members, active, disabled, onSwitch: () => {} }))
}

const buttons = (markup: string) =>
    [...markup.matchAll(/<button([^>]*data-testid="set-member"[^>]*)>(.*?)<\/button>/g)].map(([, attrs, inner]) => ({
        position: attrs.match(/data-position="([^"]+)"/)?.[1],
        pressed: attrs.match(/aria-pressed="([^"]+)"/)?.[1],
        disabled: / disabled=""/.test(attrs),
        dash: inner.match(/stroke-dasharray="([^"]+)"/)?.[1] ?? null,
        text: inner.replace(/<[^>]*>/g, ''),
    }))

const MEMBERS: PickerMember[] = [
    { position: 1, name: 'Boom' },
    { position: 2, name: null },
    { position: 3, name: 'Rush' },
]

describe('SetMemberPicker markup', () => {
    it('renders one set-member button per member with its position label, dash and pressed state, and an unavailable one disabled', () => {
        expect(buttons(render(MEMBERS, 3))).toEqual([
            { position: '1', pressed: 'false', disabled: false, dash: null, text: '1. Boom' },
            { position: '2', pressed: 'false', disabled: true, dash: '6 4', text: '2. unavailable' },
            { position: '3', pressed: 'true', disabled: false, dash: '2 3', text: '3. Rush' },
        ])
    })

    it('disables every member while a load is in flight', () => {
        expect(buttons(render(MEMBERS, 1, true)).map((b) => b.disabled)).toEqual([true, true, true])
    })

    it('renders nothing without a set', () => {
        expect(render(null)).toBe('')
    })
})
