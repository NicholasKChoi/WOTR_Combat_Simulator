import type { SimulationResult } from '../../../lib/aoe4-build-order/model'

export interface ChartSeries {
    key: string
    name: string
    values: number[]
}

export type RunPosition = 1 | 2 | 3

export interface ChartRun {
    position: RunPosition
    name: string
    result: SimulationResult
}

export type LineStyle = 'solid' | 'dashed' | 'dotted'

export const RUN_STROKE_DASH: Readonly<Record<RunPosition, string | undefined>> = { 1: undefined, 2: '6 4', 3: '2 3' }

export const RUN_LINE_STYLE: Readonly<Record<RunPosition, LineStyle>> = { 1: 'solid', 2: 'dashed', 3: 'dotted' }

const RUN_LINE_CUE: Readonly<Record<LineStyle, string>> = { solid: '\u2500\u2500\u2500', dashed: '\u2504\u2504\u2504', dotted: '\u2508\u2508\u2508' }

export const memberLabel = (position: RunPosition, name: string | null): string => `${position}. ${RUN_LINE_CUE[RUN_LINE_STYLE[position]]} ${name ?? 'unavailable'}`

export const runKey = (position: RunPosition, key: string): string => (position === 1 ? key : `m${position}:${key}`)

export const activeRun = <T extends { position: RunPosition }>(runs: readonly T[], activePosition: RunPosition): T => runs.find((run) => run.position === activePosition) ?? runs[0]

const RUN_KEY_PREFIX = /^m\d+:/

const seriesKeyOf = (rowKey: string): string => rowKey.replace(RUN_KEY_PREFIX, '')

export interface TimedSeries {
    times: number[]
    series: ChartSeries[]
}

export interface RunSeries extends TimedSeries {
    position: RunPosition
    name: string
}

export type ChartRow = { t: number } & Record<string, number>

export function toChartRows(runs: readonly RunSeries[]): ChartRow[] {
    const rows = new Map<number, ChartRow>()
    for (const t of runs.flatMap((run) => run.times).sort((a, b) => a - b)) {
        if (!rows.has(t)) rows.set(t, { t })
    }
    for (const run of runs) {
        run.times.forEach((t, i) => {
            const row = rows.get(t)!
            for (const s of run.series) row[runKey(run.position, s.key)] = s.values[i]
        })
    }
    return [...rows.values()]
}

interface UnionKey {
    key: string
    name: string
    position: RunPosition
}

// Each key once, in the order of the first run (by list order) that has it.
function unionKeys(runs: readonly RunSeries[]): UnionKey[] {
    const union = new Map<string, UnionKey>()
    for (const run of runs) {
        for (const s of run.series) if (!union.has(s.key)) union.set(s.key, { key: s.key, name: s.name, position: run.position })
    }
    return [...union.values()]
}

const MAX_LINE_OFFSET = 0.45

// Slot i of n gets i * MAX_LINE_OFFSET / n, so offsets are distinct, never negative and always below half a count.
export function lineOffsets(keys: readonly string[]): Record<string, number> {
    return Object.fromEntries(keys.map((key, i) => [key, (i * MAX_LINE_OFFSET) / keys.length]))
}

// Rows for integer-valued series whose lines would coincide: each line is lifted by its key's offset, and the same key
// takes the same offset in every run. Slots go to the visible keys of the union; hidden keys take none.
export function toOffsetChartRows(runs: readonly RunSeries[], hidden: ReadonlySet<string>): ChartRow[] {
    const offsets = lineOffsets(unionKeys(runs).map((u) => u.key).filter((key) => !hidden.has(key)))
    const lift = (row: ChartRow): ChartRow => {
        const lifted: ChartRow = { t: row.t }
        for (const [key, value] of Object.entries(row)) {
            if (key === 't') continue
            const offset = offsets[seriesKeyOf(key)]
            lifted[key] = offset === undefined || typeof value !== 'number' ? value : value + offset
        }
        return lifted
    }
    return toChartRows(runs).map(lift)
}

// The offset is below half a count, so rounding a lifted value gives back the integer count.
export const trueCount = (row: ChartRow, key: string): number => Math.round(row[key])

const MAX_Y_TICK_STEPS = 5

export interface WholeNumberAxis {
    domain: [number, number]
    ticks: number[]
}

// The top is the smallest whole number at or above the highest visible drawn value (at least 1). Ticks are whole
// multiples of a step chosen so there are at most MAX_Y_TICK_STEPS steps; the top itself may fall between ticks.
export function wholeNumberAxis(rows: readonly ChartRow[], hidden: ReadonlySet<string>): WholeNumberAxis {
    const visible = rows.flatMap((row) =>
        Object.entries(row).filter(([key, value]) => key !== 't' && Number.isFinite(value) && !hidden.has(seriesKeyOf(key))),
    )
    const top = Math.max(1, Math.ceil(Math.max(0, ...visible.map(([, value]) => value))))
    const step = Math.ceil(top / MAX_Y_TICK_STEPS)
    const ticks = Array.from({ length: Math.floor(top / step) + 1 }, (_, i) => i * step)
    return { domain: [0, top], ticks }
}

export function valueAt(times: readonly number[], values: readonly number[], at: number): number {
    const next = times.findIndex((t) => t >= at)
    if (next === -1) return values[values.length - 1]
    if (times[next] === at || next === 0) return values[next]
    const span = times[next] - times[next - 1]
    return values[next - 1] + ((values[next] - values[next - 1]) * (at - times[next - 1])) / span
}

export const PALETTE: readonly string[] = [
    '#1f77b4', '#ff7f0e', '#2ca02c', '#d62728', '#9467bd',
    '#8c564b', '#e377c2', '#7f7f7f', '#bcbd22', '#17becf',
    '#393b79', '#e6550d', '#31a354', '#756bb1', '#843c39',
    '#637939', '#ad494a',
]

export function seriesColor(index: number): string {
    return PALETTE[index % PALETTE.length]
}

// A key's colour is its place in the union of the runs' keys, so the same key has one colour in every run.
export function keyColors(runs: readonly RunSeries[]): Map<string, string> {
    return new Map(unionKeys(runs).map((u, i) => [u.key, seriesColor(i)]))
}

export interface LegendItem {
    key: string
    name: string
    color: string
    lineStyle: LineStyle
}

export function legendItems(runs: readonly RunSeries[]): LegendItem[] {
    return unionKeys(runs).map((u, i) => ({ key: u.key, name: u.name, color: seriesColor(i), lineStyle: RUN_LINE_STYLE[u.position] }))
}

export interface RunLine {
    position: RunPosition
    key: string
    dataKey: string
    name: string
    color: string
    dash: string | undefined
    hidden: boolean
}

// `drawnRunCount` is how many runs the chart draws: the series name carries the run only when two or more are.
export function runLines(runs: readonly RunSeries[], hidden: ReadonlySet<string>, drawnRunCount: number): RunLine[] {
    const colors = keyColors(runs)
    return runs.flatMap((run) =>
        run.series.map((s) => ({
            position: run.position,
            key: s.key,
            dataKey: runKey(run.position, s.key),
            name: drawnRunCount >= 2 ? `${s.name} (${run.position}. ${run.name})` : s.name,
            color: colors.get(s.key)!,
            dash: RUN_STROKE_DASH[run.position],
            hidden: isLineHidden(hidden, s.key),
        })),
    )
}

export function isLineHidden(hidden: ReadonlySet<string>, seriesKey: string): boolean {
    return hidden.has(seriesKey)
}

export function toggleHidden<T>(hidden: ReadonlySet<T>, key: T): Set<T> {
    const next = new Set(hidden)
    if (!next.delete(key)) next.add(key)
    return next
}

// Rounds to at most 1 decimal without a trailing zero; a non-number (a missing value) passes through.
export function formatChartValue<T>(value: T): T | string {
    return typeof value === 'number' ? String(Math.round(value * 10) / 10) : value
}
