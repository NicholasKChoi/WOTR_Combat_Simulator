import { AGE_NAMES, type SimulationResult } from '../../../lib/aoe4-build-order/model'
import type { RunPosition } from './chart-rows'

export const KEY_TIMES = [600, 900, 1200] as const
const AGES = [2, 3, 4] as const

type KeyTime = (typeof KEY_TIMES)[number]
type KeyAge = (typeof AGES)[number]

export type KeyValue = { value: number } | { value: null; reason: 'run-ended' | 'not-reached' }

export interface KeyNumbers {
    militarySpent: Record<KeyTime, KeyValue>
    ageReachedAt: Record<KeyAge, KeyValue>
    populationCapReachedAt: KeyValue
}

export interface CompareRun {
    position: RunPosition
    name: string
    numbers: KeyNumbers | null
    status: 'ok' | 'running' | 'unavailable' | 'failed'
    durationSeconds: number | null
}

export interface CompareTableRow {
    key: string
    label: string
    cells: { position: RunPosition; value: KeyValue | null }[]
    best: RunPosition[]
}

const reachedValue = (value: number | null | undefined): KeyValue => (value == null ? { value: null, reason: 'not-reached' } : { value })

function militaryAt(result: SimulationResult, t: number): KeyValue {
    const i = result.times.indexOf(t)
    const spent = i < 0 ? undefined : result.spent.military[i]
    return spent === undefined ? { value: null, reason: 'run-ended' } : { value: spent }
}

export function keyNumbers(result: SimulationResult): KeyNumbers {
    const age = (a: KeyAge) => reachedValue(result.ages.find((entry) => entry.age === a)?.reachedAt)
    return {
        militarySpent: { 600: militaryAt(result, 600), 900: militaryAt(result, 900), 1200: militaryAt(result, 1200) },
        ageReachedAt: { 2: age(2), 3: age(3), 4: age(4) },
        populationCapReachedAt: reachedValue(result.populationCapReachedAt),
    }
}

interface RowSpec {
    key: string
    label: string
    read(numbers: KeyNumbers): KeyValue
    higherIsBetter: boolean
}

const ROW_SPECS: readonly RowSpec[] = [
    ...KEY_TIMES.map((t) => ({ key: `military-${t}`, label: `Military spent at ${t / 60} min`, read: (n: KeyNumbers) => n.militarySpent[t], higherIsBetter: true })),
    ...AGES.map((a) => ({ key: `age-${a}`, label: `${AGE_NAMES[a]} age reached`, read: (n: KeyNumbers) => n.ageReachedAt[a], higherIsBetter: false })),
    { key: 'pop-cap', label: 'Population cap reached', read: (n: KeyNumbers) => n.populationCapReachedAt, higherIsBetter: false },
]

function bestPositions(cells: CompareTableRow['cells'], higherIsBetter: boolean): RunPosition[] {
    const valued = cells.flatMap((cell) => (cell.value !== null && cell.value.value !== null ? [{ position: cell.position, value: cell.value.value }] : []))
    if (valued.length < 2) return []
    const best = (higherIsBetter ? Math.max : Math.min)(...valued.map((entry) => entry.value))
    return valued.filter((entry) => entry.value === best).map((entry) => entry.position)
}

export function compareTable(runs: readonly CompareRun[]): { rows: CompareTableRow[] } {
    const rows = ROW_SPECS.map(({ key, label, read, higherIsBetter }): CompareTableRow => {
        const cells = runs.map((run) => ({ position: run.position, value: run.status === 'ok' && run.numbers !== null ? read(run.numbers) : null }))
        return { key, label, cells, best: bestPositions(cells, higherIsBetter) }
    })
    return { rows: rows.filter((row) => row.cells.some((cell) => cell.value !== null && cell.value.value !== null)) }
}
