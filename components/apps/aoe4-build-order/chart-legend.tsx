import cn from 'classnames'
import { useRef } from 'react'

import { CHART_MARKER_KINDS, type ChartMarker, type ChartMarkerKind } from '../../../lib/aoe4-build-order/model'
import { type RunPosition, type RunSeries, RUN_LINE_STYLE, legendItems } from './chart-rows'
import { MARKER_COLORS, MARKER_KIND_LABELS } from './chart-markers'
import styles from './results.module.css'
import { useMarkerControlHeight } from './use-marker-control-height'

interface SeriesLegendProps {
    runs: readonly RunSeries[]
    hidden: ReadonlySet<string>
    onToggle(key: string): void
}

export function SeriesLegend({ runs, hidden, onToggle }: SeriesLegendProps) {
    return (
        <div className={cn(styles.legend, 'small mb-2')} data-testid="chart-series-legend">
            <h4 className="h6 mb-1">Series</h4>
            <div className="d-flex flex-wrap gap-2">
                {legendItems(runs).map((item) => (
                    <button
                        key={item.key}
                        type="button"
                        className="btn btn-sm btn-outline-secondary d-inline-flex align-items-center gap-1"
                        data-testid="chart-series-legend-item"
                        data-series={item.key}
                        aria-pressed={!hidden.has(item.key)}
                        style={hidden.has(item.key) ? { opacity: 0.5 } : undefined}
                        onClick={() => onToggle(item.key)}
                    >
                        <span
                            data-testid="chart-series-legend-swatch"
                            style={{ display: 'inline-block', width: 24, borderTop: `2px ${item.lineStyle} ${item.color}` }}
                        />
                        {item.name}
                    </button>
                ))}
            </div>
        </div>
    )
}

export function RunLegend({ runs }: { runs: readonly { position: RunPosition; name: string }[] }) {
    return (
        <p className={cn(styles.legend, 'small mb-3')} data-testid="chart-run-legend">
            {runs.map((run) => (
                <span key={run.position} className="me-3" data-testid="chart-run-legend-item" data-run={run.position} data-line-style={RUN_LINE_STYLE[run.position]}>
                    <span className="me-1" style={{ display: 'inline-block', width: 24, borderTop: `2px ${RUN_LINE_STYLE[run.position]} currentColor` }} />
                    {`${run.position}. ${run.name}`}
                </span>
            ))}
        </p>
    )
}

interface MarkerControlProps {
    markers: readonly ChartMarker[]
    hidden: ReadonlySet<ChartMarkerKind>
    active: ChartMarkerKind | null
    onToggle(kind: ChartMarkerKind): void
    onHover(kind: ChartMarkerKind | null): void
    onFocusKind(kind: ChartMarkerKind | null): void
}

export function MarkerControl({ markers, hidden, active, onToggle, onHover, onFocusKind }: MarkerControlProps) {
    const kinds = CHART_MARKER_KINDS.filter((kind) => markers.some((m) => m.kind === kind))
    const root = useRef<HTMLDivElement>(null)
    useMarkerControlHeight(root, kinds.length > 0)
    if (kinds.length === 0) return null
    return (
        <div ref={root} className={cn(styles.legend, styles.markerControl, 'small')} data-testid="chart-marker-legend">
            <h3 className="h6 mb-1">Markers</h3>
            <ul className="list-inline mb-0">
                {kinds.map((kind) => (
                    <li key={kind} className="list-inline-item">
                        <button
                            type="button"
                            className={styles.markerButton}
                            data-testid="chart-marker-legend-item"
                            data-kind={kind}
                            data-active={kind === active ? 'true' : undefined}
                            aria-pressed={!hidden.has(kind)}
                            aria-label={`${MARKER_KIND_LABELS[kind]} markers`}
                            style={hidden.has(kind) ? { opacity: 0.5 } : undefined}
                            onClick={() => onToggle(kind)}
                            onMouseEnter={() => onHover(kind)}
                            onMouseLeave={() => onHover(null)}
                            onFocus={() => onFocusKind(kind)}
                            onBlur={() => onFocusKind(null)}
                        >
                            <span
                                className="d-inline-block me-1 align-middle"
                                style={{ width: 2, height: 14, backgroundColor: MARKER_COLORS[kind] }}
                            />
                            {MARKER_KIND_LABELS[kind]}
                        </button>
                    </li>
                ))}
            </ul>
        </div>
    )
}
