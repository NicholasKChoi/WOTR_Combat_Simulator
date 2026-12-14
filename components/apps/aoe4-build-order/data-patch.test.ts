import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { DataPatchLine, OlderPatchNotice } from './data-patch'
import type { PatchedSave } from './patch-notice'

const CURRENT = '17.1.12388'

function notice(saves: PatchedSave[]): string {
    return renderToStaticMarkup(createElement(OlderPatchNotice, { current: CURRENT, saves }))
}

describe('DataPatchLine', () => {
    it('reads the game data patch under data-patch', () => {
        const html = renderToStaticMarkup(createElement(DataPatchLine, { dataPatch: CURRENT }))
        expect(html).toMatch(/^<p data-testid="data-patch"[^>]*>Game data: patch 17\.1\.12388<\/p>$/)
    })
})

describe('OlderPatchNotice', () => {
    it.each([
        { label: 'an empty list', saves: [] },
        { label: 'a save at the current patch', saves: [{ label: 'Same', dataPatch: CURRENT }] },
        { label: 'a save with no patch', saves: [{ label: 'None' }] },
    ])('renders nothing for $label', ({ saves }) => {
        expect(notice(saves)).toBe('')
    })

    const saves: PatchedSave[] = [
        { label: 'Zeta set', dataPatch: '17.0.12182' },
        { label: 'Current member', dataPatch: CURRENT },
        { label: 'Alpha member', dataPatch: '16.9.1' },
        { label: 'No patch member' },
    ]

    it('names the current patch and each older save with its recorded patch, in input order', () => {
        const text = notice(saves).replace(/<[^>]+>/g, ' ')
        expect(text).toContain(`patch ${CURRENT}`)
        const zeta = text.indexOf('Zeta set: patch 17.0.12182')
        const alpha = text.indexOf('Alpha member: patch 16.9.1')
        expect(zeta).toBeGreaterThan(-1)
        expect(alpha).toBeGreaterThan(zeta)
    })

    it('does not name a save at the current patch or with no patch', () => {
        const html = notice(saves)
        expect(html).not.toContain('Current member')
        expect(html).not.toContain('No patch member')
    })

    it('is a status block with no alert role, tabindex or control', () => {
        const html = notice(saves)
        expect(html).toContain('data-testid="older-patch-notice"')
        expect(html).toContain('role="status"')
        expect(html).not.toContain('role="alert"')
        expect(html).not.toMatch(/tabindex/i)
        expect(html).not.toMatch(/<(a|button|input|select|textarea)[\s>]/)
    })

    it('escapes a name with markup', () => {
        expect(notice([{ label: '<b>x</b>', dataPatch: '1' }])).not.toContain('<b>')
    })
})
