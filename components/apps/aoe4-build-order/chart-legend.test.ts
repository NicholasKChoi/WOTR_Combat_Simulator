import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import type { ChartMarker, ChartMarkerKind } from '../../../lib/aoe4-build-order/model'
import type { RunPosition, RunSeries } from './chart-rows'
import { MarkerControl, RunLegend, SeriesLegend } from './chart-legend'

const runOf = (position: RunPosition, ...keys: string[]): RunSeries => ({ position, name: `Build ${position}`, times: [0, 5], series: keys.map((key) => ({ key, name: key, values: [1, 2] })) })

describe('RunLegend markup', () => {
    const items = (runs: { position: RunPosition; name: string }[]) =>
        [...renderToStaticMarkup(createElement(RunLegend, { runs })).matchAll(/<span[^>]*data-testid="chart-run-legend-item"[^>]*>(.*?)<\/span>(.*?)<\/span>/g)].map((m) => ({
            run: m[0].match(/data-run="([^"]+)"/)?.[1],
            style: m[0].match(/data-line-style="([^"]+)"/)?.[1],
            swatch: m[1].match(/border-top:([^;"]*)/)?.[1],
            text: m[2],
        }))

    it('lists one item per run named by position and name, with its line style and a swatch in that dash', () => {
        expect(items([{ position: 1, name: 'Boom' }, { position: 2, name: 'Rush' }, { position: 3, name: 'Late' }])).toEqual([
            { run: '1', style: 'solid', swatch: '2px solid currentColor', text: '1. Boom' },
            { run: '2', style: 'dashed', swatch: '2px dashed currentColor', text: '2. Rush' },
            { run: '3', style: 'dotted', swatch: '2px dotted currentColor', text: '3. Late' },
        ])
    })

    it('lists only the runs it is given', () => {
        expect(items([{ position: 3, name: 'Late' }]).map((i) => i.run)).toEqual(['3'])
    })
})

describe('MarkerControl markup', () => {
    const markers: ChartMarker[] = [
        { kind: 'blacksmith', label: 'steeled-arrow', at: 4 },
        { kind: 'age-up', label: 'Feudal', at: 2 },
        { kind: 'blacksmith', label: 'iron-undermesh', at: 5 },
        { kind: 'economy', label: 'Wheelbarrow', at: 3 },
    ]
    const html = (hidden: ChartMarkerKind[] = [], active: ChartMarkerKind | null = null, list: ChartMarker[] = markers) =>
        renderToStaticMarkup(createElement(MarkerControl, { markers: list, hidden: new Set(hidden), active, onToggle: () => {}, onHover: () => {}, onFocusKind: () => {} }))
    const items = (markup: string) =>
        [...markup.matchAll(/<button[^>]*data-testid="chart-marker-legend-item"[^>]*>/g)].map((m) => ({
            kind: m[0].match(/data-kind="([^"]+)"/)?.[1],
            pressed: m[0].match(/aria-pressed="([^"]+)"/)?.[1],
            name: m[0].match(/aria-label="([^"]+)"/)?.[1],
            style: m[0].match(/style="([^"]*)"/)?.[1],
            active: m[0].includes('data-active="true"'),
        }))

    it('gives the control the sticky class in place of the bottom margin utility, and no series legend gets it', () => {
        const root = (markup: string) => markup.match(/<div class="([^"]*)"/)?.[1].split(' ')
        expect(root(html())).toContain('markerControl')
        expect(root(html())).not.toContain('mb-3')
        const series = renderToStaticMarkup(createElement(SeriesLegend, { runs: [runOf(1, 'a')], hidden: new Set<string>(), onToggle: () => {} }))
        expect(root(series)).not.toContain('markerControl')
    })

    it('lists one item per kind present, in kind order, named for the kind', () => {
        expect(items(html()).map((i) => [i.kind, i.name])).toEqual([
            ['age-up', 'Age-up markers'],
            ['economy', 'Economy markers'],
            ['blacksmith', 'Blacksmith markers'],
        ])
    })

    it('titles the control with an h3 Markers heading and puts the swatch before the label text', () => {
        expect(html()).toMatch(/data-testid="chart-marker-legend"[^>]*><h3 class="h6 mb-1">Markers<\/h3>/)
        expect(html()).toMatch(/data-kind="age-up"[^>]*><span[^>]*background-color:#b8860b[^>]*><\/span>Age-up<\/button>/)
    })

    it('renders nothing without markers', () => {
        expect(html([], null, [])).toBe('')
    })

    it('is pressed and full opacity while shown, not pressed and at 50% opacity while hidden', () => {
        const [shown, hidden] = [items(html()).find((i) => i.kind === 'economy'), items(html(['economy'])).find((i) => i.kind === 'economy')]
        expect(shown).toMatchObject({ pressed: 'true', style: undefined })
        expect(hidden).toMatchObject({ pressed: 'false', style: 'opacity:0.5' })
        expect(items(html(['economy'])).filter((i) => i.pressed === 'false').map((i) => i.kind)).toEqual(['economy'])
    })

    it('marks only the item whose kind is active', () => {
        expect(items(html([], 'economy')).filter((i) => i.active).map((i) => i.kind)).toEqual(['economy'])
        expect(html([], null)).not.toContain('data-active')
    })
})

describe('SeriesLegend markup', () => {
    const runs = [runOf(1, 'a', 'b'), runOf(2, 'b', 'p')]
    const html = (hidden: string[], list: RunSeries[] = runs) => renderToStaticMarkup(createElement(SeriesLegend, { runs: list, hidden: new Set(hidden), onToggle: () => {} }))
    const items = (markup: string) =>
        [...markup.matchAll(/<button[^>]*data-testid="chart-series-legend-item"[^>]*>/g)].map((m) => ({
            key: m[0].match(/data-series="([^"]+)"/)?.[1],
            pressed: m[0].match(/aria-pressed="([^"]+)"/)?.[1],
            style: m[0].match(/style="([^"]*)"/)?.[1],
        }))
    const swatches = (markup: string) => [...markup.matchAll(/data-testid="chart-series-legend-swatch" style="([^"]*)"/g)].map((m) => m[1].match(/border-top:2px (\w+)/)?.[1])

    it('is pressed and full opacity while shown, not pressed and at 50% opacity while hidden, including a key only run 2 has', () => {
        expect(items(html([]))).toEqual([
            { key: 'a', pressed: 'true', style: undefined },
            { key: 'b', pressed: 'true', style: undefined },
            { key: 'p', pressed: 'true', style: undefined },
        ])
        expect(items(html(['b', 'p']))).toEqual([
            { key: 'a', pressed: 'true', style: undefined },
            { key: 'b', pressed: 'false', style: 'opacity:0.5' },
            { key: 'p', pressed: 'false', style: 'opacity:0.5' },
        ])
    })

    it('draws the swatch in the line style of the lowest position that has the key', () => {
        expect(swatches(html([]))).toEqual(['solid', 'solid', 'dashed'])
        expect(swatches(html([], [runOf(2, 'a'), runOf(3, 'b')]))).toEqual(['dashed', 'dotted'])
    })

    it('lists a key both runs have once', () => {
        expect(items(html([])).map((i) => i.key)).toEqual(['a', 'b', 'p'])
    })

    it('reads the same pressed value as the marker control for a shown and a hidden entry', () => {
        const markers: ChartMarker[] = [{ kind: 'economy', label: 'Wheelbarrow', at: 3 }]
        const markerPressed = (hidden: ChartMarkerKind[]) =>
            renderToStaticMarkup(createElement(MarkerControl, { markers, hidden: new Set(hidden), active: null, onToggle: () => {}, onHover: () => {}, onFocusKind: () => {} })).match(/aria-pressed="([^"]+)"/)?.[1]
        expect(items(html([]))[0].pressed).toBe(markerPressed([]))
        expect(items(html(['a']))[0].pressed).toBe(markerPressed(['economy']))
    })
})
