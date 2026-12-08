import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import type { RunPosition } from './chart-rows'
import { CollapseCaret } from './collapse-caret'
import type { CompareRun, KeyNumbers, KeyValue } from './compare'
import { ComparePanel } from './compare-panel'

const ENDED: KeyValue = { value: null, reason: 'run-ended' }
const NOT_REACHED: KeyValue = { value: null, reason: 'not-reached' }

const numbers = (military: [number, KeyValue, KeyValue], age2: number | null): KeyNumbers => ({
    militarySpent: { 600: { value: military[0] }, 900: military[1], 1200: military[2] },
    ageReachedAt: { 2: age2 === null ? NOT_REACHED : { value: age2 }, 3: NOT_REACHED, 4: NOT_REACHED },
    populationCapReachedAt: NOT_REACHED,
})

const okRun = (position: RunPosition, name: string, military: [number, KeyValue, KeyValue], age2: number | null, durationSeconds = 750): CompareRun => ({
    position,
    name,
    numbers: numbers(military, age2),
    status: 'ok',
    durationSeconds,
})

const pending = (position: RunPosition, status: CompareRun['status']): CompareRun => ({ position, name: `Build ${position}`, numbers: null, status, durationSeconds: null })

function panel(runs: CompareRun[], activePosition: RunPosition | null = null, collapsed = false): string {
    return renderToStaticMarkup(createElement(ComparePanel, { runs, activePosition, collapsed, onToggleCollapsed: () => {} }))
}

const body = (markup: string): string => markup.slice(markup.indexOf('data-testid="compare-body"'))
const tag = (markup: string, testId: string): string => markup.match(new RegExp(`<[^>]*data-testid="${testId}"[^>]*>`))?.[0] ?? ''
const cells = (markup: string, key: string): string[] => {
    const rowHtml = markup.split('data-testid="compare-row"').find((chunk) => chunk.startsWith(` data-key="${key}"`)) ?? ''
    return rowHtml.split('<td').slice(2).map((cell) => cell.split('</tr>')[0])
}
const text = (html: string): string => html.replace(/<[^>]*>/g, '').replace(/^[^>]*>/, '')
const headers = (markup: string): string[] => (/<thead>[\s\S]*<\/thead>/.exec(markup)?.[0] ?? '').split(/<th[ >]/).slice(1).map((h) => h.split('</th>')[0])

const TWO = [okRun(1, 'Fast', [500, ENDED, { value: 70 }], 300), okRun(2, 'Slow', [400, { value: 80 }, ENDED], 450, 900)]

describe('ComparePanel', () => {
    it('renders the heading, expanded caret and a body holding the table, with no pin control or delta column', () => {
        const markup = panel(TWO, 1)
        expect(markup).toContain('data-testid="compare-panel"')
        expect(markup).toMatch(/data-testid="compare-heading"[^>]*>Key results</)
        expect(tag(markup, 'compare-collapse')).toContain('aria-expanded="true"')
        expect(tag(markup, 'compare-collapse')).toContain('aria-controls="compare-body"')
        expect(tag(markup, 'compare-body')).toContain('data-collapsed="false"')
        expect(body(markup)).toContain('data-testid="compare-key-numbers"')
        for (const gone of ['pin-run', 'unpin-run', 'pinned-label', 'data-direction', 'Delta']) expect(markup).not.toContain(gone)
    })

    it('collapsed, keeps the heading and caret and renders nothing inside the body', () => {
        const markup = panel(TWO, 1, true)
        expect(markup).toMatch(/data-testid="compare-heading"/)
        expect(tag(markup, 'compare-collapse')).toContain('aria-expanded="false"')
        expect(tag(markup, 'compare-body')).toContain('data-collapsed="true"')
        expect(body(markup)).not.toMatch(/data-testid="compare-(key-numbers|empty|scroll)"/)
    })

    it('headers read position, dot and name with data-position, and (editing) only on the active run of a set', () => {
        const markup = panel(TWO, 2)
        expect(headers(markup).slice(1).map(text)).toEqual(['1. Fast', '2. Slow (editing)'])
        expect(headers(markup).slice(1).map((h) => /data-position="(\d)"/.exec(h)?.[1])).toEqual(['1', '2'])
    })

    it('marks no header when no set is open', () => {
        expect(headers(panel([TWO[0]], null)).map(text)).toEqual(['Key number', '1. Fast'])
    })

    it('marks data-best and text-success on exactly the best cells, every tied one included', () => {
        const markup = panel([okRun(1, 'A', [500, ENDED, ENDED], 300), okRun(2, 'B', [400, ENDED, ENDED], 300), okRun(3, 'C', [500, ENDED, ENDED], 450)], 1)
        const cellOf = (key: string) => cells(markup, key)
        expect(cellOf('military-600').map((c) => c.includes('data-best="true"'))).toEqual([true, false, true])
        expect(cellOf('military-600').map((c) => c.includes('text-success'))).toEqual([true, false, true])
        expect(cellOf('age-2').map((c) => c.includes('data-best="true"'))).toEqual([true, true, false])
        expect(cellOf('age-2').map((c) => c.includes('text-success'))).toEqual([true, true, false])
        expect(cellOf('age-2').map((c) => /data-position="(\d)"/.exec(c)?.[1])).toEqual(['1', '2', '3'])
    })

    it('shows the formatted value, each run own end time for a missing value, not reached for an age never reached, and drops a row nobody reached', () => {
        const markup = panel(TWO, 1)
        expect(cells(markup, 'military-600').map(text)).toEqual(['500', '400'])
        expect(cells(markup, 'age-2').map(text)).toEqual(['5:00', '7:30'])
        expect(cells(markup, 'military-900').map(text)).toEqual(['run ends at 12:30', '80'])
        expect(cells(markup, 'military-1200').map(text)).toEqual(['70', 'run ends at 15:00'])
        expect(cells(panel([TWO[0], okRun(2, 'Slow', [400, ENDED, ENDED], null)], 1), 'age-2').map(text)).toEqual(['5:00', 'not reached'])
        expect(markup).not.toContain('data-key="age-3"')
        expect(markup).not.toContain('data-key="pop-cap"')
    })

    it.each([
        ['running', '…'],
        ['unavailable', 'unavailable'],
        ['failed', 'could not run'],
    ] as const)('reads %s as %s in that run column only, and never marks it best', (status, expected) => {
        const markup = panel([okRun(1, 'A', [500, ENDED, ENDED], 300), pending(2, status)], 1)
        expect(cells(markup, 'military-600').map(text)).toEqual(['500', expected])
        expect(cells(markup, 'military-600').some((c) => c.includes('data-best'))).toBe(false)
    })

    it('one run gives one value column and no marked cell', () => {
        const markup = panel([TWO[0]], null)
        expect(headers(markup)).toHaveLength(2)
        expect(cells(markup, 'military-600')).toHaveLength(1)
        expect(markup).not.toContain('data-best')
    })

    it('renders no table until a run has numbers', () => {
        const markup = panel([pending(1, 'running'), pending(2, 'failed')], 1)
        expect(body(markup)).not.toMatch(/data-testid="compare-(key-numbers|empty|scroll)"/)
        expect(panel([], null)).not.toMatch(/data-testid="compare-(key-numbers|empty)"/)
    })

    it('renders compare-empty when every row is dropped', () => {
        const blank: KeyNumbers = { ...numbers([0, ENDED, ENDED], null), militarySpent: { 600: ENDED, 900: ENDED, 1200: ENDED } }
        const markup = panel([{ ...TWO[0], numbers: blank }], null)
        expect(markup).toContain('data-testid="compare-empty"')
        expect(markup).not.toContain('compare-key-numbers')
    })
})

describe('CollapseCaret', () => {
    it.each([
        [true, 'Collapse key results'],
        [false, 'Expand key results'],
    ])('labels expanded=%s as %s and controls its target', (expanded, label) => {
        const markup = renderToStaticMarkup(createElement(CollapseCaret, { expanded, name: 'key results', controlsId: 'target-id', onToggle: () => {}, testId: 'caret' }))
        expect(markup).toContain(`aria-label="${label}"`)
        expect(markup).toContain('aria-controls="target-id"')
        expect(markup).toContain(`aria-expanded="${expanded}"`)
    })
})
