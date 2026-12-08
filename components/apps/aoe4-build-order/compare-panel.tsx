import cn from 'classnames'

import { formatMinSec } from '../../../lib/aoe4-build-order/format-time'
import type { RunPosition } from './chart-rows'
import { CollapseCaret } from './collapse-caret'
import { type CompareRun, type CompareTableRow, compareTable } from './compare'
import results from './results.module.css'
import workbench from './workbench.module.css'

interface ComparePanelProps {
    runs: readonly CompareRun[]
    activePosition: RunPosition | null
    collapsed: boolean
    onToggleCollapsed: () => void
}

const NON_OK_TEXT = { running: '…', unavailable: 'unavailable', failed: 'could not run', ok: '' } as const

function cellText(row: CompareTableRow, value: CompareTableRow['cells'][number]['value'], run: CompareRun): string {
    if (value === null) return NON_OK_TEXT[run.status]
    if (value.value !== null) return row.key.startsWith('military-') ? String(Math.round(value.value)) : formatMinSec(value.value)
    return value.reason === 'run-ended' ? `run ends at ${formatMinSec(run.durationSeconds ?? 0)}` : 'not reached'
}

export function ComparePanel({ runs, activePosition, collapsed, onToggleCollapsed }: ComparePanelProps) {
    return (
        <section data-testid="compare-panel" className="mb-3">
            <div className={workbench.compareHeader}>
                <h3 className="h5 mb-0" data-testid="compare-heading">
                    Key results
                </h3>
                <CollapseCaret expanded={!collapsed} name="key results" controlsId="compare-body" onToggle={onToggleCollapsed} testId="compare-collapse" />
            </div>
            <div id="compare-body" data-testid="compare-body" className={workbench.compareBody} data-collapsed={collapsed ? 'true' : 'false'} hidden={collapsed}>
                {collapsed || !runs.some((run) => run.numbers !== null) ? null : <CompareTable runs={runs} activePosition={activePosition} />}
            </div>
        </section>
    )
}

function CompareTable({ runs, activePosition }: { runs: readonly CompareRun[]; activePosition: RunPosition | null }) {
    const { rows } = compareTable(runs)
    if (rows.length === 0) return <p data-testid="compare-empty" className="mt-3">Nothing to compare yet</p>
    return (
        <div data-testid="compare-scroll" className={cn(results.scrollBox, 'mt-3')}>
            <table data-testid="compare-key-numbers" className={cn(results.scrolledTable, 'table table-sm')}>
                <thead>
                    <tr>
                        <th>Key number</th>
                        {runs.map((run) => (
                            <th key={run.position} data-position={run.position}>
                                {`${run.position}. ${run.name}${run.position === activePosition ? ' (editing)' : ''}`}
                            </th>
                        ))}
                    </tr>
                </thead>
                <tbody>
                    {rows.map((row) => (
                        <tr key={row.key} data-testid="compare-row" data-key={row.key}>
                            <td>{row.label}</td>
                            {row.cells.map((cell, i) => {
                                const best = row.best.includes(cell.position)
                                return (
                                    <td key={cell.position} data-testid="compare-cell" data-position={cell.position} data-best={best ? 'true' : undefined} className={best ? 'text-success' : undefined}>
                                        {cellText(row, cell.value, runs[i])}
                                    </td>
                                )
                            })}
                        </tr>
                    ))}
                </tbody>
            </table>
        </div>
    )
}
