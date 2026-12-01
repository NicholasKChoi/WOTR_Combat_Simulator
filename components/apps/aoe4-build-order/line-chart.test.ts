import { createElement } from 'react'
import { renderToString } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import type { ChartMarker } from '../../../lib/aoe4-build-order/model'
import type { RunPosition } from './chart-rows'
import { type ChartRunData, SeriesChart, bandIn, timeMarkDrawn, timeMarksToDraw } from './line-chart'

const runData = (position: RunPosition, series: ChartRunData['series'] = [{ key: 'a', name: 'A', values: [1, 2] }], markers: ChartMarker[] = [], timeMark: ChartRunData['timeMark'] = null): ChartRunData => ({
    position,
    name: `Build ${position}`,
    times: [0, 5],
    series,
    markers,
    upgradeDots: [],
    timeMark,
})

const renderRuns = (runs: ChartRunData[], props: Partial<Parameters<typeof SeriesChart>[0]> = {}) =>
    renderToString(createElement(SeriesChart, { testId: 'chart-x', title: 'Units produced', yLabel: 'Units', runs, activePosition: 1, ...props }))

const render = (series: ChartRunData['series'], markers?: ChartMarker[]) => renderRuns([runData(1, series, markers)])

describe('SeriesChart server render', () => {
    it('renders the wrapper and title with series', () => {
        const html = render([{ key: 'a', name: 'A', values: [1, 2] }])
        expect(html).toContain('data-testid="chart-x"')
        expect(html).toContain('Units produced')
    })

    it('renders the wrapper and title without series', () => {
        const html = render([])
        expect(html).toContain('data-testid="chart-x"')
        expect(html).toContain('Units produced')
    })
})

describe('chart controls', () => {
    const controls = { collapsed: false, dragging: false, reorderHelpId: 'help', onToggle: () => {}, onMoveKey: () => {}, onHandlePointerDown: () => {} }
    const series = [{ key: 'a', name: 'A', values: [1, 2] }]
    const renderWith = (layout?: Partial<typeof controls>) =>
        renderToString(
            createElement(SeriesChart, {
                testId: 'chart-x',
                title: 'Gather rates',
                yLabel: 'Units',
                runs: [runData(1, series)],
                activePosition: 1,
                headerControls: createElement('span', { 'data-testid': 'extra-control' }),
                layout: layout && { ...controls, ...layout },
            }),
        )
    const button = (html: string, id: string) => html.match(new RegExp(`<button[^>]*data-testid="${id}"[^>]*>`))?.[0] ?? ''

    it('renders a tbody root with a header row, then one body row whose single cell spans four columns', () => {
        const html = renderWith({})
        expect(html).toMatch(/^<tbody[^>]*data-testid="chart-x"/)
        expect(html).toMatch(/<\/tbody>$/)
        const rows = [...html.matchAll(/<tr[^>]*data-testid="([^"]+)"[^>]*>/g)].map((m) => m[1])
        expect(rows).toEqual(['chart-header-row', 'chart-body-row'])
        const bodyRow = html.slice(html.indexOf('data-testid="chart-body-row"'))
        expect([...bodyRow.matchAll(/<td[^>]*>/g)].map((m) => m[0])).toEqual([expect.stringContaining('colSpan="4"')])
        expect(html).toMatch(/<th scope="rowgroup"[^>]*><h3[^>]*>Gather rates<\/h3><\/th>/)
    })

    it('has no handle and no caret without layout', () => {
        const html = renderWith()
        for (const id of ['chart-drag-handle', 'chart-collapse']) expect(html).not.toContain(id)
    })

    it('keeps an empty hidden body whose id is the aria-controls target when collapsed, and the header controls visible', () => {
        const html = renderWith({ collapsed: true })
        const controlsId = button(html, 'chart-collapse').match(/aria-controls="([^"]+)"/)?.[1]
        expect(button(html, 'chart-collapse')).toContain('aria-expanded="false"')
        expect(html).toContain('data-collapsed="true"')
        expect(html).toMatch(/<tr[^>]*data-testid="chart-body-row"[^>]*hidden/)
        expect(html).toMatch(new RegExp(`<div(?=[^>]*data-testid="chart-body")(?=[^>]*id="${controlsId}")(?=[^>]*hidden)[^>]*></div>`))
        expect(html).not.toContain('chart-series-legend')
        expect(html).toContain('extra-control')
    })

    it('shows the legend in a visible body when expanded', () => {
        const html = renderWith({})
        const controlsId = button(html, 'chart-collapse').match(/aria-controls="([^"]+)"/)?.[1]
        expect(button(html, 'chart-collapse')).toContain('aria-expanded="true"')
        expect(html).toContain('data-collapsed="false"')
        expect(html).toMatch(/<tr(?![^>]*hidden)[^>]*data-testid="chart-body-row"/)
        expect(html).toMatch(new RegExp(`<div(?=[^>]*data-testid="chart-body")(?=[^>]*id="${controlsId}")(?![^>]*hidden)[^>]*>`))
        expect(html).toContain('chart-series-legend')
        expect(html).toContain('extra-control')
    })

    it('marks the section dragging only while dragged', () => {
        expect(renderWith({ dragging: true })).toContain('data-dragging="true"')
        expect(renderWith({})).not.toContain('data-dragging')
    })
})

describe('run legend', () => {
    const controls = { collapsed: true, dragging: false, reorderHelpId: 'help', onToggle: () => {}, onMoveKey: () => {}, onHandlePointerDown: () => {} }
    const legendCount = (html: string) => html.match(/data-testid="chart-run-legend"/g)?.length ?? 0
    const itemsOf = (html: string) => [...html.matchAll(/<span[^>]*data-testid="chart-run-legend-item"[^>]*>/g)].map((m) => [m[0].match(/data-run="([^"]+)"/)?.[1], m[0].match(/data-line-style="([^"]+)"/)?.[1]])

    it('renders one item per run after the series legend for two and for three runs', () => {
        const two = renderRuns([runData(1), runData(2)])
        expect(legendCount(two)).toBe(1)
        expect(itemsOf(two)).toEqual([['1', 'solid'], ['2', 'dashed']])
        expect(two.indexOf('data-testid="chart-series-legend"')).toBeLessThan(two.indexOf('data-testid="chart-run-legend"'))
        expect(itemsOf(renderRuns([runData(1), runData(2), runData(3)]))).toEqual([['1', 'solid'], ['2', 'dashed'], ['3', 'dotted']])
    })

    it('keys the legend by position, so runs at positions 2 and 3 get dashed and dotted items', () => {
        expect(itemsOf(renderRuns([runData(2), runData(3)]))).toEqual([['2', 'dashed'], ['3', 'dotted']])
    })

    it('renders none for one run, whatever its position, and none when the chart is collapsed', () => {
        expect(legendCount(renderRuns([runData(1)]))).toBe(0)
        expect(legendCount(renderRuns([runData(2)], { activePosition: 2 }))).toBe(0)
        expect(legendCount(renderRuns([runData(1), runData(2)], { layout: controls }))).toBe(0)
    })

    it('renders no pinned legend', () => {
        expect(renderRuns([runData(1), runData(2)])).not.toContain('chart-pinned-legend')
    })

    it('lists a key both runs have once in the series legend', () => {
        expect(renderRuns([runData(1), runData(2)]).match(/data-testid="chart-series-legend-item"/g)).toHaveLength(1)
    })

    it('counts a run with no series only while its age-up marker is drawn', () => {
        const feudal: ChartMarker = { kind: 'age-up', label: 'Feudal', at: 2 }
        expect(legendCount(renderRuns([runData(1), runData(2, [], [feudal])]))).toBe(1)
        expect(legendCount(renderRuns([runData(1), runData(2, [], [])]))).toBe(0)
        expect(legendCount(renderRuns([runData(1, undefined, [feudal]), runData(2, [], [feudal])], { markerView: { hidden: new Set(['age-up']), labelKind: null } }))).toBe(0)
    })

    it('lists only the drawn runs', () => {
        expect(itemsOf(renderRuns([runData(1), runData(2), runData(3, [], [])]))).toEqual([['1', 'solid'], ['2', 'dashed']])
    })

    it('draws no marker legend inside the chart', () => {
        expect(render([], [{ kind: 'age-up', label: 'Feudal', at: 2 }])).not.toContain('chart-marker-legend')
    })
})

describe('timeMarksToDraw', () => {
    const shown = { from: 0, to: 100 }
    const mark = (at: number | null) => (at === null ? null : { at, label: 'Population cap' })
    const runs = (a: number | null, b: number | null, c: number | null) => [
        { position: 1 as const, name: 'Boom', timeMark: mark(a) },
        { position: 2 as const, name: 'Rush', timeMark: mark(b) },
        { position: 3 as const, name: 'Late', timeMark: mark(c) },
    ]

    it('draws run 1 mark at 0 s, none for a run that never reached the cap, and none for a time outside the window', () => {
        const marks = timeMarksToDraw(runs(0, null, 500), 1, shown, true)
        expect(marks.map((m) => [m.position, m.mark.at])).toEqual([[1, 0]])
    })

    it('draws run 3 mark once the window includes its time', () => {
        expect(timeMarksToDraw(runs(0, null, 500), 1, { from: 400, to: 600 }, true).map((m) => m.position)).toEqual([3])
        expect(timeMarksToDraw(runs(0, null, 500), 1, shown, false).map((m) => m.position)).toEqual([1, 3])
    })

    it('labels only the active run mark', () => {
        expect(timeMarksToDraw(runs(10, 20, 30), 2, shown, false).map((m) => [m.position, m.labelled])).toEqual([[1, false], [2, true], [3, false]])
    })

    it('titles a mark with its label, its time as m:ss, and the run position and name', () => {
        const [, other] = timeMarksToDraw(runs(10, 75, 30), 1, shown, false)
        expect(other.title).toContain('Population cap')
        expect(other.title).toContain('1:15')
        expect(other.title).toContain('2')
        expect(other.title).toContain('Rush')
    })
})

describe('series legend and label rows', () => {
    it('titles the series legend', () => {
        const html = render([{ key: 'a', name: 'A', values: [1, 2] }], [{ kind: 'age-up', label: 'Feudal', at: 2 }])
        expect(html).toMatch(/data-testid="chart-series-legend"[^>]*><h4[^>]*>Series<\/h4>/)
    })

    it('renders one pressed-state button per series with its key', () => {
        const html = render([{ key: 'a', name: 'A', values: [1, 2] }, { key: 'b', name: 'B', values: [1, 2] }])
        expect([...html.matchAll(/data-series="([^"]+)" aria-pressed="true"/g)].map((m) => m[1])).toEqual(['a', 'b'])
    })

    it('renders the label-row count, 0 without markers and 0 on the server with markers', () => {
        expect(render([])).toContain('data-label-rows="0"')
        const html = render([{ key: 'a', name: 'A', values: [1, 2] }], [{ kind: 'age-up', label: 'Feudal', at: 2 }, { kind: 'other', label: 'x', at: 3 }])
        expect(html).toContain('data-label-rows="0"')
    })
})

describe('bandIn', () => {
    const shown = { from: 100, to: 200 }
    it.each([
        ['a span inside the window is kept', { from: 120, to: 150 }, { from: 120, to: 150 }],
        ['a span crossing the start is clipped to it', { from: 50, to: 150 }, { from: 100, to: 150 }],
        ['a span crossing the end is clipped to it', { from: 150, to: 300 }, { from: 150, to: 200 }],
        ['a span around the window becomes the window', { from: 0, to: 300 }, { from: 100, to: 200 }],
        ['a span wholly before the window is absent', { from: 10, to: 90 }, null],
        ['a span ending at the window start has no width inside it', { from: 50, to: 100 }, null],
        ['a span starting at the window end has no width inside it', { from: 200, to: 250 }, null],
        ['a point inside is kept', { from: 150, to: 150 }, { from: 150, to: 150 }],
        ['a point on the start edge is kept', { from: 100, to: 100 }, { from: 100, to: 100 }],
        ['a point on the end edge is kept', { from: 200, to: 200 }, { from: 200, to: 200 }],
        ['a point outside is absent', { from: 201, to: 201 }, null],
    ])('%s', (_name, band, expected) => {
        expect(bandIn(band, shown)).toEqual(expected)
    })
})

describe('timeMarkDrawn', () => {
    const shown = { from: 100, to: 200 }
    const markAt = (at: number) => ({ at, label: 'Population cap' })
    it.each([
        ['before the window', 99, true, false],
        ['on the start edge', 100, true, true],
        ['inside the window', 150, true, true],
        ['on the end edge', 200, true, true],
        ['after the window', 201, true, false],
        ['outside the window while not zoomed', 50, false, true],
    ])('a mark %s is drawn: %s', (_name, at, zoomed, expected) => {
        expect(timeMarkDrawn(markAt(at), shown, zoomed)).toBe(expected)
    })

    it('draws no mark when there is none, zoomed or not', () => {
        expect(timeMarkDrawn(null, shown, false)).toBe(false)
        expect(timeMarkDrawn(null, shown, true)).toBe(false)
    })
})
