import { describe, expect, it } from 'vitest'
import type { ChartMarkerKind } from '../../../lib/aoe4-build-order/model'
import { type ChartRow, type ChartSeries, type RunPosition, type RunSeries, PALETTE, RUN_LINE_STYLE, RUN_STROKE_DASH, activeRun, formatChartValue, isLineHidden, keyColors, legendItems, lineOffsets, runKey, runLines, seriesColor, toChartRows, toOffsetChartRows, toggleHidden, trueCount, valueAt, wholeNumberAxis } from './chart-rows'

const run = (position: RunPosition, times: number[], series: ChartSeries[], name = `Build ${position}`): RunSeries => ({ position, name, times, series })
const line = (key: string, values: number[] = [], name = key.toUpperCase()): ChartSeries => ({ key, name, values })

describe('runKey and RUN_STROKE_DASH', () => {
    it.each<[RunPosition, string, string | undefined, string]>([
        [1, 'food', undefined, 'solid'],
        [2, 'food', '6 4', 'dashed'],
        [3, 'food', '2 3', 'dotted'],
    ])('position %i gives the data key for %s, dash %s and line style %s', (position, key, dash, style) => {
        expect(runKey(position, key)).toBe(position === 1 ? 'food' : `m${position}:food`)
        expect(RUN_STROKE_DASH[position]).toBe(dash)
        expect(RUN_LINE_STYLE[position]).toBe(style)
    })
})

describe('activeRun', () => {
    const runs = [run(1, [], []), run(2, [], []), run(3, [], [])]
    it('returns the run at the active position', () => {
        expect(activeRun(runs, 2)).toBe(runs[1])
    })
    it('returns the first run when no run has the position', () => {
        expect(activeRun(runs.slice(0, 2), 3)).toBe(runs[0])
    })
})


describe('toChartRows', () => {
    it('makes one row per time with a bare-keyed value per series for one run at position 1', () => {
        const rows = toChartRows([run(1, [0, 5, 10], [line('a', [1, 2, 3]), line('b', [4, 5, 6])])])
        expect(rows).toEqual([{ t: 0, a: 1, b: 4 }, { t: 5, a: 2, b: 5 }, { t: 10, a: 3, b: 6 }])
    })

    it('returns rows with only t when there are no series', () => {
        expect(toChartRows([run(1, [0, 5], [])])).toEqual([{ t: 0 }, { t: 5 }])
    })

    it('returns no rows for empty times', () => {
        expect(toChartRows([run(1, [], [line('a')])])).toEqual([])
    })

    it('keys a lone run at position 2 by its position, not by the run count', () => {
        const rows = toChartRows([run(2, [0, 5], [line('a', [1, 2])])])
        expect(rows).toEqual([{ t: 0, 'm2:a': 1 }, { t: 5, 'm2:a': 2 }])
        expect('a' in rows[0]).toBe(false)
    })

    it('spans the union of times for runs of different lengths and leaves a key out of times outside its run', () => {
        const rows = toChartRows([
            run(1, [0, 5, 10], [line('a', [1, 2, 3])]),
            run(2, [0, 5], [line('a', [4, 5])]),
            run(3, [0, 5, 10, 15], [line('a', [7, 8, 9, 10])]),
        ])
        expect(rows).toEqual([
            { t: 0, a: 1, 'm2:a': 4, 'm3:a': 7 },
            { t: 5, a: 2, 'm2:a': 5, 'm3:a': 8 },
            { t: 10, a: 3, 'm3:a': 9 },
            { t: 15, 'm3:a': 10 },
        ])
        expect('a' in rows[3]).toBe(false)
        expect('m2:a' in rows[2]).toBe(false)
    })

    it('merges a time two runs share into one row and sorts a union whose later run starts earlier', () => {
        const rows = toChartRows([run(1, [5, 10], [line('a', [1, 2])]), run(2, [0, 5], [line('a', [3, 4])])])
        expect(rows).toEqual([{ t: 0, 'm2:a': 3 }, { t: 5, a: 1, 'm2:a': 4 }, { t: 10, a: 2 }])
    })

    it('puts a later run values under its own key even when only a later run has the series', () => {
        const rows = toChartRows([run(1, [0], [line('a', [1])]), run(3, [0], [line('z', [9])])])
        expect(rows).toEqual([{ t: 0, a: 1, 'm3:z': 9 }])
    })
})

describe('keyColors', () => {
    const runs = [run(1, [], [line('a'), line('b')]), run(2, [], [line('c'), line('a')]), run(3, [], [line('d'), line('c'), line('b')])]

    it('numbers a key by its place in the union of keys in position order, one colour in every run', () => {
        expect([...keyColors(runs)]).toEqual([['a', seriesColor(0)], ['b', seriesColor(1)], ['c', seriesColor(2)], ['d', seriesColor(3)]])
    })

    it('numbers a run keys from the union, not from that run own series list', () => {
        expect(keyColors([run(1, [], [line('a')]), run(2, [], [line('b')])]).get('b')).toBe(seriesColor(1))
    })

    it('numbers one run keys by their place in its series', () => {
        expect(keyColors([run(1, [], [line('x'), line('y')])]).get('y')).toBe(seriesColor(1))
    })
})

describe('seriesColor', () => {
    it('has at least 15 distinct palette colors', () => {
        expect(PALETTE.length).toBeGreaterThanOrEqual(15)
        expect(new Set(PALETTE).size).toBe(PALETTE.length)
    })

    it('gives distinct colors within one palette cycle and wraps after it', () => {
        const colors = PALETTE.map((_, i) => seriesColor(i))
        expect(new Set(colors).size).toBe(PALETTE.length)
        expect(seriesColor(PALETTE.length)).toBe(seriesColor(0))
        expect(seriesColor(PALETTE.length + 1)).toBe(seriesColor(1))
    })
})

describe('toggleHidden', () => {
    it.each([
        [['a'], 'b', ['a', 'b']],
        [['a', 'b'], 'a', ['b']],
        [[], 'a', ['a']],
    ])('toggles %j with %s to %j without mutating the input', (start, key, expected) => {
        const input = new Set<string>(start)
        expect(toggleHidden(input, key)).toEqual(new Set(expected))
        expect(input).toEqual(new Set(start))
    })

    it.each<[ChartMarkerKind[], ChartMarkerKind, ChartMarkerKind[]]>([
        [['economy'], 'age-up', ['economy', 'age-up']],
        [['economy', 'age-up'], 'economy', ['age-up']],
    ])('toggles the marker kind set %j with %s to %j without mutating the input', (start, key, expected) => {
        const input = new Set<ChartMarkerKind>(start)
        expect(toggleHidden(input, key)).toEqual(new Set(expected))
        expect(input).toEqual(new Set(start))
    })
})

describe('legendItems', () => {
    const runs = [run(1, [], [line('a'), line('b'), line('c')]), run(2, [], [line('c', [], 'C two'), line('b'), line('z')]), run(3, [], [line('y')])]

    it('lists each key once in union order, named from the lowest position that has it, with that position line style', () => {
        expect(legendItems(runs).map((i) => [i.key, i.name, i.lineStyle])).toEqual([
            ['a', 'A', 'solid'],
            ['b', 'B', 'solid'],
            ['c', 'C', 'solid'],
            ['z', 'Z', 'dashed'],
            ['y', 'Y', 'dotted'],
        ])
    })

    it('colours each item by its place in the union', () => {
        expect(legendItems(runs).map((i) => i.color)).toEqual([0, 1, 2, 3, 4].map(seriesColor))
    })

    it('draws every item solid for one run at position 1 and dashed for one run at position 2', () => {
        expect(legendItems([run(1, [], [line('a'), line('b')])]).map((i) => i.lineStyle)).toEqual(['solid', 'solid'])
        expect(legendItems([run(2, [], [line('a'), line('b')])]).map((i) => i.lineStyle)).toEqual(['dashed', 'dashed'])
    })
})

describe('runLines', () => {
    const runs = [
        run(1, [], [line('a'), line('b')], 'Boom'),
        run(2, [], [line('b'), line('c')], 'Rush'),
        run(3, [], [line('c')], 'Late'),
    ]
    const none = new Set<string>()

    it('gives each run and key its data key, dash, the key colour, and the hidden flag', () => {
        expect(runLines(runs, none, 3).map((l) => [l.dataKey, l.dash, l.color, l.hidden])).toEqual([
            ['a', undefined, seriesColor(0), false],
            ['b', undefined, seriesColor(1), false],
            ['m2:b', '6 4', seriesColor(1), false],
            ['m2:c', '6 4', seriesColor(2), false],
            ['m3:c', '2 3', seriesColor(2), false],
        ])
    })

    it('names a line by its series alone with fewer than two runs drawn and with the run when two or more are', () => {
        expect(runLines(runs, none, 1).map((l) => l.name)).toEqual(['A', 'B', 'B', 'C', 'C'])
        expect(runLines(runs, none, 2).map((l) => l.name)).toEqual(['A (1. Boom)', 'B (1. Boom)', 'B (2. Rush)', 'C (2. Rush)', 'C (3. Late)'])
        expect(runLines(runs, none, 0)[0].name).toBe('A')
    })

    it('hides a bare key in every run, not only the line whose data key equals it', () => {
        const lines = runLines(runs, new Set(['b']), 3)
        expect(lines.filter((l) => l.hidden).map((l) => l.dataKey)).toEqual(['b', 'm2:b'])
    })

    it('keeps a lone run at position 2 under m2: keys with the 6 4 dash and bare names', () => {
        const lines = runLines([run(2, [], [line('a')], 'Rush')], none, 1)
        expect(lines.map((l) => [l.dataKey, l.dash, l.name])).toEqual([['m2:a', '6 4', 'A']])
    })
})

describe('isLineHidden', () => {
    it('hides a series by its plain key', () => {
        const hidden = new Set(['a'])
        expect(isLineHidden(hidden, 'a')).toBe(true)
        expect(isLineHidden(hidden, 'b')).toBe(false)
    })

    it('hides a series whose own key starts with a run prefix only when that exact key is hidden', () => {
        expect(isLineHidden(new Set(['m2:x']), 'm2:x')).toBe(true)
        expect(isLineHidden(new Set(['x']), 'm2:x')).toBe(false)
    })
})

describe('formatChartValue', () => {
    it.each([
        [92.630712227254, '92.6'],
        [40, '40'],
        [0.04, '0'],
        [-0.04, '0'],
        [1234.56, '1234.6'],
        [null, null],
        [undefined, undefined],
        ['n/a', 'n/a'],
    ])('formats %s as %s', (value, expected) => {
        expect(formatChartValue(value)).toBe(expected)
    })
})

describe('lineOffsets', () => {
    it.each([2, 3, 17])('gives %i slots distinct offsets in slot order, never negative and below half a building', (n) => {
        const keys = Array.from({ length: n }, (_, i) => `k${i}`)
        const offsets = keys.map((k) => lineOffsets(keys)[k])
        expect(new Set(offsets).size).toBe(n)
        for (const [i, offset] of offsets.entries()) {
            expect(offset).toBeGreaterThanOrEqual(0)
            expect(offset).toBeLessThan(0.5)
            if (i > 0) expect(offset).toBeGreaterThan(offsets[i - 1])
        }
    })
})

describe('toOffsetChartRows', () => {
    const series = [line('a', [1, 0, 2]), line('b', [1, 0, 1]), line('c', [1, 0, 1])]
    const times = [0, 5, 10]
    const one = [run(1, times, series)]
    const none = new Set<string>()

    it('draws equal counts at distinct values, each within half a building above its true count', () => {
        const rows = toOffsetChartRows(one, none)
        const raw = toChartRows(one)
        expect(raw[0].a).toBe(raw[0].b)
        expect(new Set([rows[0].a, rows[0].b, rows[0].c]).size).toBe(3)
        rows.forEach((row, i) => {
            for (const s of series) {
                expect(row[s.key]).toBeGreaterThanOrEqual(s.values[i])
                expect(row[s.key]).toBeLessThan(s.values[i] + 0.5)
            }
        })
    })

    it('keeps a building at the same offset at every time and a count of 0 at or above 0', () => {
        const rows = toOffsetChartRows(one, none)
        expect(rows[1].c).toBeGreaterThan(0)
        for (const s of series) {
            const offsets = rows.map((row, i) => row[s.key] - s.values[i])
            for (const offset of offsets) expect(offset).toBeCloseTo(offsets[0])
        }
    })

    it('gives a hidden building no slot, so the others sit where a chart without it draws them', () => {
        const without = toOffsetChartRows([run(1, times, series.slice(1))], none)
        const hiddenRows = toOffsetChartRows(one, new Set(['a']))
        expect(hiddenRows.map((r) => [r.b, r.c])).toEqual(without.map((r) => [r.b, r.c]))
    })

    it('draws a later run line at the offset of the same key in run 1 and gives a key only run 3 has its own slot', () => {
        const runs = [
            run(1, times, series),
            run(2, times, [line('b', [1, 0, 1]), line('z', [1, 0, 1])]),
            run(3, times, [line('y', [1, 0, 1]), line('a', [1, 0, 2])]),
        ]
        const rows = toOffsetChartRows(runs, none)
        expect(rows[0]['m2:b']).toBe(rows[0].b)
        expect(rows[0]['m3:a']).toBe(rows[0].a)
        const all = [rows[0].a, rows[0].b, rows[0].c, rows[0]['m2:z'], rows[0]['m3:y']]
        expect(new Set(all).size).toBe(5)
        for (const value of all) {
            expect(value - 1).toBeGreaterThanOrEqual(0)
            expect(value - 1).toBeLessThan(0.5)
        }
        expect(rows[0]['m3:y']).toBeGreaterThan(rows[0]['m2:z'])
    })

    it('gives a hidden key no slot in any run', () => {
        const runs = [run(1, times, series), run(2, times, [line('a', [1, 0, 2]), line('z', [1, 0, 1])])]
        const hiddenRows = toOffsetChartRows(runs, new Set(['a']))
        expect(hiddenRows[0].a).toBe(1)
        expect(hiddenRows[0]['m2:a']).toBe(1)
        const without = toOffsetChartRows([run(1, times, series.slice(1)), run(2, times, [line('z', [1, 0, 1])])], none)
        expect(hiddenRows.map((r) => [r.b, r.c, r['m2:z']])).toEqual(without.map((r) => [r.b, r.c, r['m2:z']]))
    })

    it.each([
        ['run 1 ends before a longer run 2', times],
        ['run 1 series have fewer values than times', [...times, 15]],
    ])('keeps a missing run 1 value undefined, not NaN, when %s', (_case, firstTimes) => {
        const runs = [run(1, firstTimes, series), run(2, [...times, 15], [line('a', [1, 0, 2, 3])])]
        const rows = toOffsetChartRows(runs, none)
        expect(rows[3].t).toBe(15)
        expect(rows[3]['m2:a']).toBe(3 + rows[0].a - 1)
        expect(rows[3].b).toBeUndefined()
    })
})

describe('wholeNumberAxis', () => {
    const none = new Set<string>()
    const rowsWith = (a: number, b: number): ChartRow[] => [{ t: 0, a: 0, b: 0 }, { t: 10, a, b }]

    it.each([
        [1.225, 0.5, [0, 2], [0, 1, 2]],
        [0.3, 0, [0, 1], [0, 1]],
        [0, 0, [0, 1], [0, 1]],
        [3, 2.4, [0, 3], [0, 1, 2, 3]],
        [13.2, 1, [0, 14], [0, 3, 6, 9, 12]],
    ])('tops the axis at the smallest whole number at or above %s with whole ticks from 0', (a, b, domain, ticks) => {
        expect(wholeNumberAxis(rowsWith(a, b), none)).toEqual({ domain, ticks })
    })

    it('ignores hidden buildings in every run, even when a later run holds the highest value', () => {
        const rows: ChartRow[] = [{ t: 0, a: 7.2, b: 1.1, 'm2:a': 9.2, 'm3:a': 12.4 }]
        expect(wholeNumberAxis(rows, none).domain).toEqual([0, 13])
        expect(wholeNumberAxis(rows, new Set(['a'])).domain).toEqual([0, 2])
    })

    it('counts a visible key m2: line', () => {
        expect(wholeNumberAxis([{ t: 0, a: 1, 'm2:a': 9.2 }], none).domain).toEqual([0, 10])
    })
})

describe('trueCount', () => {
    it('returns the integer count for a row drawn with an offset, not the drawn value', () => {
        const row = toOffsetChartRows([run(1, [0], [line('a', [0]), line('b', [2])])], new Set())[0]
        expect(row.b).not.toBe(2)
        expect(trueCount(row, 'b')).toBe(2)
        expect(trueCount(row, 'a')).toBe(0)
    })

    it('returns the integer count for a lifted m2: value', () => {
        const row = toOffsetChartRows([run(1, [0], [line('a', [0]), line('b', [1])]), run(2, [0], [line('b', [3])])], new Set())[0]
        expect(row['m2:b']).not.toBe(3)
        expect(trueCount(row, 'm2:b')).toBe(3)
    })
})

describe('valueAt', () => {
    const times = [0, 10, 20]
    const values = [0, 5, 8]

    it.each([
        [0, 0],
        [10, 5],
        [4, 2],
        [12.5, 5.75],
        [20, 8],
        [25, 8],
    ])('at %s gives %s', (at, expected) => {
        expect(valueAt(times, values, at)).toBeCloseTo(expected, 10)
    })
})
