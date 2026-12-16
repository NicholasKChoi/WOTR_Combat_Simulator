import cn from 'classnames'

import styles from './step-annotation.module.css'
import { STEP_KINDS, STILL_WAITING, copyLineText, finishedText, formatStepTime, isDone, waitedText, type StepAnnotation, type StepKind, type StepRun } from './step-annotations'

export const KIND_CLASS: Record<StepKind, string> = {
    'age-up': styles.kindAgeUp,
    research: styles.kindResearch,
    military: styles.kindMilitary,
    villager: styles.kindVillager,
    building: styles.kindBuilding,
    economy: styles.kindEconomy,
    other: styles.kindOther,
}

const LEGEND_KINDS = (Object.keys(STEP_KINDS) as StepKind[]).filter((kind) => STEP_KINDS[kind] !== null)

export function StepKindBadge({ kind }: { kind: StepKind }) {
    const label = STEP_KINDS[kind]
    return label === null ? null : (
        <span data-testid="step-kind-badge" data-kind={kind} className={cn(styles.badge, KIND_CLASS[kind])}>
            {label}
        </span>
    )
}

export function StepKindLegend() {
    return (
        <div data-testid="step-kind-legend" className={styles.legendRow}>
            {LEGEND_KINDS.map((kind) => (
                <span key={kind} data-kind={kind} className={cn(styles.badge, KIND_CLASS[kind])}>
                    {STEP_KINDS[kind]}
                </span>
            ))}
        </div>
    )
}

// A skipped step gave up on purpose, so its wait, however long, is not a warning.
export function annotationToneClass(run: StepRun | undefined, stale: boolean): string {
    const warn = run !== undefined && run.status !== 'skipped' && (run.status === 'not-reached' || run.status === 'waiting' || run.flagged || run.longWait)
    return cn(warn && styles.warn, stale && styles.stale)
}

export function StepTimes({ run, labelled }: { run: StepRun; labelled: boolean }) {
    const started = <span data-testid="step-started">{formatStepTime(run.startedAt)}</span>
    const finished = (
        <span data-testid="step-finished" className={labelled ? undefined : styles.gutterEndTime}>
            {finishedText(run)}
        </span>
    )
    return (
        <span className={styles.times}>
            {labelled ? (
                <>
                    <span>Started {started}</span>
                    <span>Finished {finished}</span>
                </>
            ) : (
                <>
                    {started}
                    {finished}
                </>
            )}
        </span>
    )
}

function StepCopies({ copies }: { copies: readonly StepRun[] }) {
    const done = copies.filter(isDone).length
    return (
        <>
            <div data-testid="step-copies">{`${done} of ${copies.length} done`}</div>
            <details data-testid="step-copy-list" className={styles.copyList}>
                <summary>Each copy</summary>
                {copies.map((copy, i) => (
                    <div key={i} data-testid="step-copy" data-copy={i + 1} data-status={copy.status} className={styles.copy}>
                        <div>{copyLineText(copy, i + 1)}</div>
                        {copy.blockedBy === '' ? null : <div>Blocked by: {copy.blockedBy}</div>}
                    </div>
                ))}
            </details>
        </>
    )
}

export function StepRunCell({ annotation, stale }: { annotation: StepAnnotation; stale: boolean }) {
    const { kind, run, copies } = annotation
    const waited = run === null ? null : waitedText(run)
    return (
        <td
            data-testid="step-run"
            data-stale={stale ? 'true' : undefined}
            className={cn(styles.runCell, styles.kindBorder, KIND_CLASS[kind], annotationToneClass(run ?? undefined, stale))}
        >
            <StepKindBadge kind={kind} />
            {run === null ? null : (
                <>
                    <StepTimes run={run} labelled />
                    <div>
                        {waited === STILL_WAITING ? null : 'Waited '}
                        <span data-testid="step-waited">{waited}</span>
                    </div>
                    <div data-testid="step-blocked-by">{run.blockedBy}</div>
                    {copies.length >= 2 ? <StepCopies copies={copies} /> : null}
                </>
            )}
        </td>
    )
}
