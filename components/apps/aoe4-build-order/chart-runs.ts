import type { ChartMarker, ChartMarkerKind } from '../../../lib/aoe4-build-order/model'
import { type ChartSeries, type RunPosition, isLineHidden } from './chart-rows'
import { ageUpMarkers } from './chart-markers'
import { type TimeWindow, inWindow } from './chart-zoom'

interface MarkedRun {
    position: RunPosition
    name: string
    markers: readonly ChartMarker[]
}

export interface RunAgeUp {
    position: RunPosition
    name: string
    marker: ChartMarker
}

const drawnIn = (markers: readonly ChartMarker[], shown: TimeWindow | null): ChartMarker[] => (shown ? markers.filter((m) => inWindow(m.at, shown)) : [...markers])

// The age-up markers drawn for the runs other than the active one. They follow the Age-up toggle, except that
// they always show when the active run has no age-up marker to hide. `shown` is null when the chart is not zoomed.
export function otherRunAgeUps(runs: readonly MarkedRun[], activePosition: RunPosition, hiddenKinds: ReadonlySet<ChartMarkerKind>, shown: TimeWindow | null): RunAgeUp[] {
    const active = runs.find((run) => run.position === activePosition)
    if (hiddenKinds.has('age-up') && ageUpMarkers(active?.markers ?? []).length > 0) return []
    return runs
        .filter((run) => run.position !== activePosition)
        .flatMap((run) => drawnIn(ageUpMarkers(run.markers), shown).map((marker) => ({ position: run.position, name: run.name, marker })))
}

// A run is drawn when one of its lines is visible or one of its age-up markers is drawn.
export function drawnRunPositions(
    runs: readonly (MarkedRun & { series: readonly ChartSeries[] })[],
    activePosition: RunPosition,
    hidden: ReadonlySet<string>,
    hiddenKinds: ReadonlySet<ChartMarkerKind>,
    shown: TimeWindow | null,
): RunPosition[] {
    const others = new Set(otherRunAgeUps(runs, activePosition, hiddenKinds, shown).map((a) => a.position))
    const activeAgeUp = !hiddenKinds.has('age-up') && runs.some((run) => run.position === activePosition && drawnIn(ageUpMarkers(run.markers), shown).length > 0)
    return runs
        .filter((run) => run.series.some((s) => !isLineHidden(hidden, s.key)) || others.has(run.position) || (run.position === activePosition && activeAgeUp))
        .map((run) => run.position)
}
