import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import type { SimulationResult } from '../../../lib/aoe4-build-order/model'
import { DEFAULT_CHART_LAYOUT } from './chart-layout'
import type { ChartRun, RunPosition } from './chart-rows'
import { Results } from './results'

const flat = (value: number) => [value, value, value]

const resultWith = (overrides: Partial<SimulationResult>): SimulationResult => ({
    markers: [],
    warnings: [],
    depletions: [],
    notes: [],
    ages: [{ age: 1, reachedAt: 0 }],
    steps: [],
    civ: 'english',
    durationSeconds: 10,
    sampleSeconds: 5,
    times: [0, 5, 10],
    unitsProduced: [],
    productionBuildings: [],
    populationCapReachedAt: null,
    spawnedPopulation: flat(0),
    gatherRates: { food: flat(1), wood: flat(2), gold: flat(3), stone: flat(4) },
    gatherers: { food: flat(1), wood: flat(2), gold: flat(0), stone: flat(0) },
    floating: { food: flat(5), wood: flat(3), gold: flat(0), stone: flat(0) },
    gathered: { food: flat(0), wood: flat(1), gold: flat(1), stone: flat(2) },
    spent: { villagers: flat(0), military: flat(0), buildings: flat(0), research: flat(0) },
    ...overrides,
})

const first = resultWith({
    markers: [{ kind: 'economy', label: 'Wheelbarrow', at: 3 }],
    warnings: [{ severity: 'warning', code: 'farm-idle', at: 5, idleVillagers: 1, message: 'Warning from run one' }],
})
const second = resultWith({
    markers: [{ kind: 'age-up', label: 'Feudal', at: 4 }],
    warnings: [{ severity: 'warning', code: 'farm-idle', at: 6, idleVillagers: 2, message: 'Warning from run two' }],
})

const html = (activePosition: RunPosition) => {
    const runs: ChartRun[] = [
        { position: 1, name: 'One', result: first },
        { position: 2, name: 'Two', result: second },
    ]
    return renderToStaticMarkup(
        createElement(Results, {
            runs,
            activePosition,
            activeStep: null,
            dimmed: false,
            describedByStatus: false,
            infoExpanded: false,
            onInfoToggle: () => {},
            chartLayout: { layout: DEFAULT_CHART_LAYOUT, move: () => null, moveTo: () => {}, toggle: () => {} },
        }),
    )
}

const markerKinds = (markup: string) => [...markup.matchAll(/data-testid="chart-marker-legend-item" data-kind="([^"]+)"/g)].map((m) => m[1])

describe('Results active run', () => {
    it('takes the warnings and the Markers control kinds from the run at the active position', () => {
        const one = html(1)
        expect(one).toContain('Warning from run one')
        expect(one).not.toContain('Warning from run two')
        expect(markerKinds(one)).toEqual(['economy'])
        const two = html(2)
        expect(two).toContain('Warning from run two')
        expect(two).not.toContain('Warning from run one')
        expect(markerKinds(two)).toEqual(['age-up'])
    })
})
