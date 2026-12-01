import { describe, expect, it } from 'vitest'
import type { ChartMarker, ChartMarkerKind } from '../../../lib/aoe4-build-order/model'
import type { RunPosition } from './chart-rows'
import { drawnRunPositions, otherRunAgeUps } from './chart-runs'

const ageUp = (label: string, at: number): ChartMarker => ({ kind: 'age-up', label, at })
const economy = (at: number): ChartMarker => ({ kind: 'economy', label: 'Wheelbarrow', at })
const run = (position: RunPosition, markers: ChartMarker[] = [], keys: string[] = ['a']) => ({
    position,
    name: `Build ${position}`,
    markers,
    series: keys.map((key) => ({ key, name: key, values: [] })),
})
const kinds = (...hidden: ChartMarkerKind[]) => new Set<ChartMarkerKind>(hidden)
const none = new Set<string>()

describe('otherRunAgeUps', () => {
    it('lists only age-up markers of the runs other than the active one, with the run position and name', () => {
        const runs = [run(1, [ageUp('Feudal', 10)]), run(2, [ageUp('Castle', 20), economy(5), { kind: 'unit-tier', label: 'veteran', at: 6 }]), run(3, [ageUp('Imperial', 30)])]
        expect(otherRunAgeUps(runs, 1, kinds(), null).map((a) => [a.position, a.name, a.marker.label])).toEqual([
            [2, 'Build 2', 'Castle'],
            [3, 'Build 3', 'Imperial'],
        ])
    })

    it('treats the run at the active position as active whatever its place in the list', () => {
        const runs = [run(2, [ageUp('Castle', 20)]), run(3, [ageUp('Imperial', 30)])]
        expect(otherRunAgeUps(runs, 2, kinds(), null).map((a) => a.position)).toEqual([3])
    })

    it('drops markers outside the zoom window, keeping both edges', () => {
        const runs = [run(1), run(2, [ageUp('a', 9), ageUp('b', 10), ageUp('c', 20), ageUp('d', 21)])]
        expect(otherRunAgeUps(runs, 1, kinds(), { from: 10, to: 20 }).map((a) => a.marker.label)).toEqual(['b', 'c'])
        expect(otherRunAgeUps(runs, 1, kinds(), null)).toHaveLength(4)
    })

    it('hides them with the Age-up toggle while the active run has an age-up marker', () => {
        const runs = [run(1, [ageUp('Feudal', 10)]), run(2, [ageUp('Castle', 20)])]
        expect(otherRunAgeUps(runs, 1, kinds('age-up'), null)).toEqual([])
        expect(otherRunAgeUps(runs, 1, kinds('economy'), null)).toHaveLength(1)
    })

    it('shows them although the Age-up kind is hidden when the active run has no age-up marker', () => {
        const runs = [run(1, [economy(3)]), run(2, [ageUp('Castle', 20)])]
        expect(otherRunAgeUps(runs, 1, kinds('age-up'), null).map((a) => a.marker.label)).toEqual(['Castle'])
    })

    it('judges the exception against the run at the active position, not the first run', () => {
        const runs = [run(1, [ageUp('Feudal', 10)]), run(2, [economy(3)])]
        expect(otherRunAgeUps(runs, 2, kinds('age-up'), null).map((a) => a.marker.label)).toEqual(['Feudal'])
    })

    it('hides them when the active run age-up is outside the window but the kind is hidden', () => {
        const runs = [run(1, [ageUp('Feudal', 500)]), run(2, [ageUp('Castle', 20)])]
        expect(otherRunAgeUps(runs, 1, kinds('age-up'), { from: 0, to: 100 })).toEqual([])
    })
})

describe('drawnRunPositions', () => {
    const drawn = (runs: ReturnType<typeof run>[], hidden: string[] = [], hiddenKinds: ChartMarkerKind[] = [], shown: { from: number; to: number } | null = null) =>
        drawnRunPositions(runs, 1, new Set(hidden), kinds(...hiddenKinds), shown)

    it('draws a single run, and two runs whose lines are visible', () => {
        expect(drawn([run(1)])).toEqual([1])
        expect(drawn([run(1), run(2)])).toEqual([1, 2])
    })

    it('does not draw a run whose every line is hidden and that has no drawn age-up', () => {
        expect(drawn([run(1, [], ['a']), run(2, [], ['b'])], ['b'])).toEqual([1])
    })

    it('draws a run whose every line is hidden while one of its age-ups is drawn', () => {
        expect(drawn([run(1, [], ['a']), run(2, [ageUp('Castle', 20)], ['b'])], ['b'])).toEqual([1, 2])
    })

    it('does not count an age-up outside the zoom window', () => {
        expect(drawn([run(1), run(2, [ageUp('Castle', 200)], ['b'])], ['b'], [], { from: 0, to: 100 })).toEqual([1])
    })

    it('does not count the other run age-ups when the Age-up kind is hidden and the active run has age-ups', () => {
        const runs = [run(1, [ageUp('Feudal', 10)]), run(2, [ageUp('Castle', 20)], ['b'])]
        expect(drawn(runs, ['b'], ['age-up'])).toEqual([1])
    })

    it('counts the other run age-ups when the Age-up kind is hidden and the active run has none', () => {
        const runs = [run(1, [economy(3)]), run(2, [ageUp('Castle', 20)], ['b'])]
        expect(drawn(runs, ['b'], ['age-up'])).toEqual([1, 2])
    })

    it('draws the run at the active position for its own age-up, whatever its place in the list', () => {
        const runs = [run(1, [], ['a']), run(2, [ageUp('Castle', 20)], ['b'])]
        expect(drawnRunPositions(runs, 2, new Set(['a', 'b']), kinds(), null)).toEqual([2])
    })

    it('does not draw the active run for an age-up outside the zoom window when its lines are hidden', () => {
        expect(drawn([run(1, [ageUp('Feudal', 500)], ['a'])], ['a'], [], { from: 0, to: 100 })).toEqual([])
    })

    it('draws the active run for its own age-up when all its lines are hidden, but not when the Age-up kind is hidden', () => {
        const runs = [run(1, [ageUp('Feudal', 10)], ['a']), run(2, [], ['b'])]
        expect(drawn(runs, ['a', 'b'])).toEqual([1])
        expect(drawn(runs, ['a', 'b'], ['age-up'])).toEqual([])
    })
})
