import { type ReactNode, useCallback, useEffect, useRef, useState } from 'react'
import type { TooltipProps } from 'recharts'
import { CartesianGrid, Line, LineChart, ReferenceArea, ReferenceDot, ReferenceLine, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { formatMinSec } from '../../../lib/aoe4-build-order/format-time'
import type { ChartMarker } from '../../../lib/aoe4-build-order/model'
import {
    type RunPosition,
    type RunSeries,
    RUN_STROKE_DASH,
    activeRun,
    formatChartValue,
    keyColors,
    runKey,
    runLines,
    toOffsetChartRows,
    toChartRows,
    toggleHidden,
    trueCount,
    type ChartRow,
    wholeNumberAxis,
} from './chart-rows'
import {
    type ChartTimeMark,
    MARKER_COLORS,
    type MarkerView,
    TIME_MARK_COLOR,
    ageUpMarkers,
    estimateLabelWidth,
    labelledMarkers,
    markerLabel,
    placeMarkers,
    timeMarkLabel,
    timeMarkLabelPosition,
    visibleMarkers,
} from './chart-markers'
import { type ChartControls, ChartHeaderRow } from './chart-header'
import { RunLegend, SeriesLegend } from './chart-legend'
import { drawnRunPositions, otherRunAgeUps } from './chart-runs'
import { ChartZoomBar } from './chart-zoom-bar'
import { type TimeWindow, inWindow, rowsInWindow } from './chart-zoom'
import { type PlotBox, useChartZoom } from './use-chart-zoom'
import type { StepSpan } from './step-annotations'
import { type UpgradeDot, upgradeDotsInDrawOrder, upgradeTierName, visibleUpgradeDots } from './result-series'
import { UpgradeTierText } from './upgrade-tier-text'
import styles from './results.module.css'

const LABEL_LINE_HEIGHT = 14
const Y_AXIS_WIDTH = 110
// Lowers the x tick labels so the 0:00 label clears the y axis's bottom tick, which is centred on the axis line; the taller axis keeps them inside the chart.
const X_TICK_MARGIN_PX = 12
const X_AXIS_HEIGHT = 40
// Mirrors recharts' default chart margin.
const CHART_MARGIN_PX = 5
const LABEL_FONT_SIZE = 12
const BAND_COLOR = '#0d6efd'

const DOT_RADIUS = 4
const RING_RADIUS = 5
const RING_TIER_TEXT_OPACITY = 0.6
// Recharts orders same-layer reference dots by registration; explicit layers keep every filled dot above every ring,
// and a ring of a lower position above one of a higher position. Each position gets its own layer, and a dot's key holds
// while its position keeps its role: a dot that remounts into the layer its predecessor left in the same commit is never
// drawn, since recharts drops the layer's registration with the old dot and the layer does not register its element again.
const RING_Z_INDEX = 600
const DOT_Z_INDEX = 600
const SELECTION_COLOR = '#6c757d'

const NO_MARKER_VIEW: MarkerView = { hidden: new Set(), labelKind: null }

function readGridBox(plot: HTMLElement | null): PlotBox | null {
    const rect = plot?.querySelector('.recharts-cartesian-grid')?.getBoundingClientRect()
    return rect ? { left: rect.left, top: rect.top, width: rect.width, height: rect.height } : null
}

export const timeMarkDrawn = (mark: ChartTimeMark | null, shown: TimeWindow, zoomed: boolean): mark is ChartTimeMark =>
    mark !== null && (!zoomed || inWindow(mark.at, shown))

export interface RunTimeMark {
    position: RunPosition
    mark: ChartTimeMark
    labelled: boolean
    title: string
}

interface TimeMarkedRun {
    position: RunPosition
    name: string
    timeMark: ChartTimeMark | null
}

// One mark per run whose own mark falls in the window. Only the active run's mark is labelled; the others carry a hover title.
export function timeMarksToDraw(runs: readonly TimeMarkedRun[], activePosition: RunPosition, shown: TimeWindow, zoomed: boolean): RunTimeMark[] {
    return runs.flatMap((run) =>
        timeMarkDrawn(run.timeMark, shown, zoomed)
            ? [{ position: run.position, mark: run.timeMark, labelled: run.position === activePosition, title: `${timeMarkLabel(run.timeMark)} (${run.position}. ${run.name})` }]
            : [],
    )
}

// A band drawn over a window: its overlap with the window when it spans time, its own time when it is one point, null when it falls outside.
export function bandIn(band: StepSpan, shown: TimeWindow): StepSpan | null {
    if (band.from === band.to) return inWindow(band.from, shown) ? band : null
    const from = Math.max(band.from, shown.from)
    const to = Math.min(band.to, shown.to)
    return from < to ? { from, to } : null
}

export interface ChartRunData extends RunSeries {
    markers: readonly ChartMarker[]
    upgradeDots: readonly UpgradeDot[]
    timeMark: ChartTimeMark | null
}

interface SeriesChartProps {
    testId: string
    title: string
    yLabel: string
    runs: readonly ChartRunData[]
    activePosition: RunPosition
    highlight?: StepSpan | null
    headerControls?: ReactNode
    layout?: ChartControls
    sectionRef?: (element: HTMLElement | null) => void
    offsetLines?: boolean
    markerView?: MarkerView
}

const trueCountFormatter: TooltipProps<number | string | readonly (number | string)[], number | string>['formatter'] = (value, _name, item) =>
    item.payload && typeof item.dataKey === 'string' ? trueCount(item.payload as ChartRow, item.dataKey) : formatChartValue(value)

export function SeriesChart({ testId, title, yLabel, runs, activePosition, highlight = null, headerControls, layout, sectionRef, offsetLines = false, markerView = NO_MARKER_VIEW }: SeriesChartProps) {
    const [hidden, setHidden] = useState<Set<string>>(new Set())
    const [chartWidth, setChartWidth] = useState<number | null>(null)
    const active = activeRun(runs, activePosition)
    const end = Math.max(1, ...runs.flatMap((run) => run.times))
    const plotWidth = Math.max(1, (chartWidth ?? 0) - Y_AXIS_WIDTH - 2 * CHART_MARGIN_PX)
    const [labelWidths, setLabelWidths] = useState<ReadonlyMap<string, number>>(new Map())
    const measureRef = useRef<SVGTextElement>(null)
    const collapsed = layout?.collapsed ?? false
    const plotElement = useRef<HTMLDivElement | null>(null)
    const zoom = useChartZoom(end, () => readGridBox(plotElement.current))
    const { shown, selection } = zoom
    const zoomed = zoom.window !== null
    const setPlotElement = useCallback(
        (element: HTMLDivElement | null) => {
            plotElement.current = element
            zoom.plotRef(element)
        },
        [zoom.plotRef],
    )
    const chartBody = useRef<HTMLDivElement>(null)
    const drawn = (list: readonly ChartMarker[]) => (zoomed ? list.filter((m) => inWindow(m.at, shown)) : list)
    const visible = drawn(visibleMarkers(active.markers, markerView.hidden))
    const labelled = labelledMarkers(visible, markerView.labelKind)
    const shownWindow = zoomed ? shown : null
    const otherAgeUps = otherRunAgeUps(runs, activePosition, markerView.hidden, shownWindow)
    const drawnRuns = drawnRunPositions(runs, activePosition, hidden, markerView.hidden, shownWindow)
    const colors = keyColors(runs)
    const lines = runLines(runs, hidden, drawnRuns.length)
    const orderedDots = upgradeDotsInDrawOrder(
        runs.map((run) => ({ position: run.position, dots: visibleUpgradeDots(run.upgradeDots, run, shown, hidden) })),
        activePosition,
    )
    const tierTexts = orderedDots.map(({ ring, dot }) => ({ at: dot.at, value: dot.value, r: ring ? RING_RADIUS : DOT_RADIUS, text: upgradeTierName(dot.label, dot.key) }))
    const nameOf = (position: RunPosition) => runs.find((run) => run.position === position)?.name ?? ''
    const labelKey = labelled.map(markerLabel).join('\n')

    useEffect(() => {
        const text = measureRef.current
        if (!text || labelKey === '' || collapsed) return
        const widths = new Map<string, number>()
        for (const label of labelKey.split('\n')) {
            text.textContent = label
            widths.set(label, text.getComputedTextLength())
        }
        setLabelWidths(widths)
    }, [labelKey, chartWidth, collapsed])

    const placed =
        chartWidth === null
            ? []
            : placeMarkers(labelled, shown.to - shown.from, plotWidth, (label) => labelWidths.get(label) ?? estimateLabelWidth(label), shown.from)
    const rows = placed.reduce((max, p) => Math.max(max, p.row + 1), 0)
    const placedByMarker = new Map(placed.map((p) => [p.marker, p]))
    const timeMarks = timeMarksToDraw(runs, activePosition, shown, zoomed)
    const bodyId = `${testId}-body`
    const allRows = offsetLines ? toOffsetChartRows(runs, hidden) : toChartRows(runs)
    const chartRows = zoomed ? rowsInWindow(allRows, shown) : allRows
    const band = highlight && zoomed ? bandIn(highlight, shown) : highlight
    const yAxis = offsetLines ? wholeNumberAxis(chartRows, hidden) : undefined

    return (
        <tbody
            ref={sectionRef}
            data-testid={testId}
            data-label-rows={rows}
            data-collapsed={collapsed ? 'true' : 'false'}
            data-dragging={layout?.dragging ? 'true' : undefined}
            data-zoom-from={zoomed ? shown.from : undefined}
            data-zoom-to={zoomed ? shown.to : undefined}
            className={styles.chartGroup}
        >
            <ChartHeaderRow title={title} bodyId={bodyId} layout={layout} controls={headerControls} />
            <tr data-testid="chart-body-row" hidden={collapsed}>
                <td colSpan={4} className={styles.chartBodyCell}>
                    <div data-testid="chart-body" id={bodyId} hidden={collapsed} ref={chartBody}>
                        {collapsed ? null : (
                            <>
                                {zoomed ? (
                                    <ChartZoomBar
                                        title={title}
                                        shown={shown}
                                        end={end}
                                        onPan={zoom.panBy}
                                        onReset={() => {
                                            zoom.reset()
                                            chartBody.current?.closest('tbody')?.querySelector<HTMLElement>('[data-testid="chart-collapse"]')?.focus()
                                        }}
                                    />
                                ) : null}
                                <div data-testid="chart-plot" ref={setPlotElement} data-drag-mode={zoom.dragMode ?? undefined} className={styles.chartPlot} onPointerDown={zoom.onPointerDown}>
                                    <ResponsiveContainer width="100%" height={360} onResize={(width) => setChartWidth(width)}>
                                        <LineChart
                                            data={chartRows}
                                            margin={{ top: CHART_MARGIN_PX + rows * LABEL_LINE_HEIGHT, right: CHART_MARGIN_PX, bottom: CHART_MARGIN_PX, left: CHART_MARGIN_PX }}
                                        >
                                            <CartesianGrid strokeDasharray="3 3" />
                                            <XAxis dataKey="t" type="number" domain={zoomed ? [shown.from, shown.to] : ['dataMin', 'dataMax']} allowDataOverflow={zoomed} tickFormatter={formatMinSec} tickMargin={X_TICK_MARGIN_PX} height={X_AXIS_HEIGHT} />
                                            <YAxis domain={yAxis?.domain} ticks={yAxis?.ticks} width={Y_AXIS_WIDTH} label={{ value: yLabel, angle: -90, position: 'insideLeft', textAnchor: 'middle' }} />
                                            <Tooltip labelFormatter={(t) => formatMinSec(Number(t))} formatter={offsetLines ? trueCountFormatter : formatChartValue} />
                                            {lines.map((line) => (
                                                <Line
                                                    key={line.dataKey}
                                                    dataKey={line.dataKey}
                                                    name={line.name}
                                                    data-series={line.dataKey}
                                                    stroke={line.color}
                                                    strokeDasharray={line.dash}
                                                    dot={false}
                                                    connectNulls={false}
                                                    isAnimationActive={false}
                                                    hide={line.hidden}
                                                />
                                            ))}
                                            {highlight && band && highlight.from < highlight.to ? (
                                                <ReferenceArea
                                                    x1={band.from}
                                                    x2={band.to}
                                                    fill={BAND_COLOR}
                                                    fillOpacity={0.15}
                                                    stroke="none"
                                                    data-testid="chart-step-band"
                                                    data-from={highlight.from}
                                                    data-to={highlight.to}
                                                />
                                            ) : null}
                                            {highlight && band && highlight.from === highlight.to ? (
                                                <ReferenceLine
                                                    x={highlight.from}
                                                    stroke={BAND_COLOR}
                                                    strokeWidth={2}
                                                    data-testid="chart-step-band"
                                                    data-from={highlight.from}
                                                    data-to={highlight.to}
                                                />
                                            ) : null}
                                            {visible.map((marker) => {
                                                const place = placedByMarker.get(marker)
                                                return (
                                                    <ReferenceLine
                                                        key={`${marker.kind}:${marker.label}:${marker.at}`}
                                                        x={marker.at}
                                                        stroke={MARKER_COLORS[marker.kind]}
                                                        data-testid="chart-marker"
                                                        data-kind={marker.kind}
                                                        data-label={marker.label}
                                                        data-at={marker.at}
                                                        label={
                                                            place && {
                                                                value: markerLabel(marker),
                                                                position: place.side === 'left' ? 'insideTopLeft' : 'insideTopRight',
                                                                fill: MARKER_COLORS[marker.kind],
                                                                fontSize: LABEL_FONT_SIZE,
                                                                offset: 0,
                                                                dx: place.dx,
                                                                dy: (place.row - rows) * LABEL_LINE_HEIGHT,
                                                            }
                                                        }
                                                    >
                                                        {place ? null : <title>{markerLabel(marker)}</title>}
                                                    </ReferenceLine>
                                                )
                                            })}
                                            {timeMarks.map(({ position, mark, labelled: markLabelled, title: markTitle }) => (
                                                <ReferenceLine
                                                    key={`time-mark:${position}`}
                                                    x={mark.at}
                                                    stroke={TIME_MARK_COLOR}
                                                    strokeWidth={2}
                                                    strokeDasharray={RUN_STROKE_DASH[position]}
                                                    data-testid="chart-time-mark"
                                                    data-run={position}
                                                    data-label={mark.label}
                                                    data-at={mark.at}
                                                    label={
                                                        markLabelled
                                                            ? {
                                                                  value: timeMarkLabel(mark),
                                                                  position: timeMarkLabelPosition(mark.at, shown.to - shown.from, plotWidth, estimateLabelWidth(timeMarkLabel(mark)), shown.from),
                                                                  fill: TIME_MARK_COLOR,
                                                                  fontSize: LABEL_FONT_SIZE,
                                                                  offset: 0,
                                                                  dy: -4,
                                                              }
                                                            : undefined
                                                    }
                                                >
                                                    {markLabelled ? null : <title>{markTitle}</title>}
                                                </ReferenceLine>
                                            ))}
                                            {otherAgeUps.map(({ position, name, marker }) => (
                                                <ReferenceLine
                                                    key={`run-marker:${position}:${marker.label}:${marker.at}`}
                                                    x={marker.at}
                                                    stroke={MARKER_COLORS['age-up']}
                                                    strokeDasharray={RUN_STROKE_DASH[position]}
                                                    data-testid="chart-run-marker"
                                                    data-run={position}
                                                    data-label={marker.label}
                                                    data-at={marker.at}
                                                >
                                                    <title>{`${marker.label} (${position}. ${name}) ${formatMinSec(marker.at)}`}</title>
                                                </ReferenceLine>
                                            ))}
                                            {orderedDots.map(({ position, ring, dot }, i) => {
                                                const color = colors.get(dot.key)!
                                                const text = (
                                                    <UpgradeTierText
                                                        texts={tierTexts}
                                                        index={i}
                                                        color={color}
                                                        fontSize={LABEL_FONT_SIZE}
                                                        opacity={ring ? RING_TIER_TEXT_OPACITY : 1}
                                                        testId={ring ? 'chart-run-upgrade-tier' : 'chart-upgrade-tier'}
                                                        series={runKey(position, dot.key)}
                                                        label={dot.label}
                                                        run={ring ? position : undefined}
                                                    />
                                                )
                                                return ring ? (
                                                    <ReferenceDot
                                                        key={`ring:${position}:${dot.key}:${dot.label}`}
                                                        x={dot.at}
                                                        y={dot.value}
                                                        r={RING_RADIUS}
                                                        zIndex={RING_Z_INDEX - position}
                                                        fill="#fff"
                                                        stroke={color}
                                                        strokeWidth={2}
                                                        strokeDasharray={RUN_STROKE_DASH[position]}
                                                        data-testid="chart-run-upgrade-dot"
                                                        data-run={position}
                                                        data-series={runKey(position, dot.key)}
                                                        data-label={dot.label}
                                                        data-at={dot.at}
                                                        label={text}
                                                    >
                                                        <title>{`${dot.label} (${position}. ${nameOf(position)}) ${formatMinSec(dot.at)}`}</title>
                                                    </ReferenceDot>
                                                ) : (
                                                    <ReferenceDot
                                                        key={`filled:${position}:${dot.key}:${dot.label}`}
                                                        x={dot.at}
                                                        y={dot.value}
                                                        r={DOT_RADIUS}
                                                        zIndex={DOT_Z_INDEX + position}
                                                        fill={color}
                                                        stroke="#fff"
                                                        data-testid="chart-upgrade-dot"
                                                        data-series={runKey(position, dot.key)}
                                                        data-label={dot.label}
                                                        data-at={dot.at}
                                                        label={text}
                                                    >
                                                        <title>{`${dot.label} ${formatMinSec(dot.at)}`}</title>
                                                    </ReferenceDot>
                                                )
                                            })}
                                            {selection ? (
                                                <ReferenceArea
                                                    x1={selection.from}
                                                    x2={selection.to}
                                                    fill={SELECTION_COLOR}
                                                    fillOpacity={0.25}
                                                    stroke="none"
                                                    data-testid="chart-zoom-selection"
                                                />
                                            ) : null}
                                        </LineChart>
                                    </ResponsiveContainer>
                                </div>
                                <SeriesLegend runs={runs} hidden={hidden} onToggle={(key) => setHidden((h) => toggleHidden(h, key))} />
                                {drawnRuns.length >= 2 && <RunLegend runs={runs.filter((run) => drawnRuns.includes(run.position))} />}
                            </>
                        )}
                    </div>
                    <svg aria-hidden="true" width="0" height="0" style={{ position: 'absolute' }}>
                        <text ref={measureRef} fontSize={LABEL_FONT_SIZE} />
                    </svg>
                </td>
            </tr>
        </tbody>
    )
}
