import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { CIV_IDS, CIV_NAMES, type CivId } from '../../../lib/aoe4-build-order/model'
import { textCiv } from '../../../lib/aoe4-build-order/parse-text'
import { CivSelect, civSelectState, withCiv } from './civ-select'

const BODY = 'start -> sheep\nproduce villager from capital-town-center'

describe('withCiv', () => {
    it.each<[string, string, CivId, string, boolean]>([
        ['adds the civ line first to an English text', BODY, 'abbasid', `civ: abbasid\n${BODY}`, false],
        ['removes the civ line when switching to English', `civ: abbasid\n${BODY}`, 'english', BODY, false],
        ['keeps one civ line when the civ is unchanged', `civ: abbasid\n${BODY}`, 'abbasid', `civ: abbasid\n${BODY}`, false],
        ['removes a civ line that follows comment and #search lines, keeping them', `# note\n#search hole A 1..2\nciv: abbasid\n${BODY}`, 'english', `# note\n#search hole A 1..2\n${BODY}`, false],
        ['moves a misplaced civ line to the front', `start -> sheep\nciv: abbasid\nproduce villager from capital-town-center`, 'abbasid', `civ: abbasid\n${BODY}`, false],
        ['collapses duplicate civ lines to one', `civ: abbasid\nciv: abbasid\n${BODY}`, 'abbasid', `civ: abbasid\n${BODY}`, false],
        ['replaces a rejected civ line', `civ: french\n${BODY}`, 'abbasid', `civ: abbasid\n${BODY}`, false],
        ['leaves a glued civ:abbasid line in place', `civ:abbasid\n${BODY}`, 'abbasid', `civ: abbasid\nciv:abbasid\n${BODY}`, true],
    ])('%s', (_name, text, civ, expected, glued) => {
        const out = withCiv(text, civ)
        expect(out).toBe(expected)
        if (!glued) expect(textCiv(out)).toBe(civ)
    })
})

describe('civSelectState', () => {
    it.each<[string, string, boolean, boolean, CivId, boolean]>([
        ['an English text', BODY, false, false, 'english', false],
        ['a civ: abbasid text', `civ: abbasid\n${BODY}`, false, false, 'abbasid', false],
        ['a civ: french text', `civ: french\n${BODY}`, false, false, 'english', false],
        ['a civ line after the start line', `start -> sheep\nciv: abbasid`, false, false, 'english', false],
        ['a set open only', BODY, false, true, 'english', true],
        ['a load running only', BODY, true, false, 'english', true],
    ])('%s: civ and disabled', (_name, text, busy, setOpen, civ, disabled) => {
        expect(civSelectState({ text, busy, setOpen })).toStrictEqual({ civ, disabled })
    })
})

describe('CivSelect', () => {
    const render = (civ: CivId, disabled: boolean) => renderToStaticMarkup(createElement(CivSelect, { civ, disabled, onChange: () => {} }))
    const options = (markup: string) => [...markup.matchAll(/<option([^>]*)>(.*?)<\/option>/g)].map(([, attrs, text]) => ({ value: attrs.match(/value="([^"]+)"/)?.[1], selected: / selected=""/.test(attrs), text }))

    it.each(CIV_IDS)('lists every civ by name with %s selected, under the label Civ', (civ) => {
        const markup = render(civ, false)
        expect(markup).toContain('>Civ</label>')
        expect(markup).toContain('data-testid="civ-select"')
        expect(options(markup)).toStrictEqual(CIV_IDS.map((id) => ({ value: id, selected: id === civ, text: CIV_NAMES[id] })))
    })

    it('renders disabled only when the prop says so', () => {
        const tag = (markup: string) => markup.match(/<select[^>]*>/)?.[0] ?? ''
        expect(tag(render('english', true))).toContain(' disabled=""')
        expect(tag(render('english', false))).not.toContain('disabled')
    })
})
