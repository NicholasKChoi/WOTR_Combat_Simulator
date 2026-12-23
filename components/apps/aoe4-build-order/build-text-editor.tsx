import cn from 'classnames'
import { useEffect, useRef, useState, type RefObject, type SyntheticEvent } from 'react'

import type { BuildOrderLines } from '../../../lib/aoe4-build-order/model'
import type { SearchLineMark } from '../../../lib/aoe4-build-order/search/search-marks'
import annotationStyles from './step-annotation.module.css'
import { KIND_CLASS, StepTimes, annotationToneClass } from './step-annotation'
import { AnnotationPopover } from './annotation-popover'
import { annotationsByLine, gutterDetailText, hasPopover, type BuildAnnotations, type StepAnnotation } from './step-annotations'
import { lineCount } from './text-lines'
import styles from './workbench.module.css'

interface BuildTextEditorProps {
    text: string
    onChange: (text: string) => void
    errorLines: readonly number[]
    annotations: BuildAnnotations | null
    searchMarks: readonly (SearchLineMark | null)[] | null
    lines: BuildOrderLines
    activeStep: number | null
    onActiveStepChange: (runStep: number | null) => void
    disabled?: boolean
    labelledBy: string
}

interface AnnotationLineProps {
    line: number
    annotation: StepAnnotation | null
    mark: SearchLineMark | null
    stale: boolean
    active: boolean
    markPopover: boolean
    textarea: RefObject<HTMLTextAreaElement | null>
    onActiveStepChange: (runStep: number | null) => void
    onPopoverLineChange: (line: number | null) => void
}

const markDetailText = (mark: SearchLineMark) => mark.uses.map(({ name, value, values }) => `${name}=${value} (${values})`).join('\n')

function AnnotationLine({ line, annotation, mark, stale, active, markPopover, textarea, onActiveStepChange, onPopoverLineChange }: AnnotationLineProps) {
    const run = annotation?.run ?? null
    const lineRef = useRef<HTMLLIElement>(null)
    const popoverText = [
        annotation !== null && run !== null && active && hasPopover(run) ? gutterDetailText(annotation) : null,
        mark !== null && markPopover ? markDetailText(mark) : null,
    ]
        .filter((part) => part !== null)
        .join('\n')
    return (
        <li
            ref={lineRef}
            data-testid="build-order-line-annotation"
            data-line={line}
            data-kind={annotation?.kind}
            data-status={run?.status}
            data-flagged={run?.flagged ? 'true' : undefined}
            data-long-wait={run?.longWait ? 'true' : undefined}
            data-stale={annotation !== null && stale ? 'true' : undefined}
            data-gutter-active={active ? 'true' : undefined}
            className={cn(annotation !== null && [annotationStyles.kindBorder, KIND_CLASS[annotation.kind], annotationToneClass(run ?? undefined, stale)])}
            onPointerEnter={() => {
                onPopoverLineChange(line)
                onActiveStepChange(run?.runStep ?? null)
            }}
            onPointerLeave={() => {
                onPopoverLineChange(null)
                onActiveStepChange(null)
            }}
        >
            {run === null ? null : <StepTimes run={run} labelled={false} />}
            {mark === null ? null : <span data-testid="build-order-line-mark" data-line={line} className={styles.lineMark} />}
            {popoverText === '' ? null : <AnnotationPopover anchor={lineRef} textarea={textarea} text={popoverText} />}
        </li>
    )
}

export function BuildTextEditor({ text, onChange, errorLines, annotations, searchMarks, lines, activeStep, onActiveStepChange, disabled = false, labelledBy }: BuildTextEditorProps) {
    const textareaRef = useRef<HTMLTextAreaElement>(null)
    const typedText = useRef<string | null>(null)
    // The hovered cell or the caret line, whichever input came last.
    const [popoverLine, setPopoverLine] = useState<number | null>(null)
    useEffect(() => {
        if (typedText.current !== text && textareaRef.current !== null) textareaRef.current.scrollLeft = 0
    }, [text])
    const rowCount = lineCount(text)
    const byLine = annotations === null ? null : annotationsByLine(annotations, lines.steps, rowCount)
    const onCaret = (e: SyntheticEvent<HTMLTextAreaElement>) => {
        const caret = lineCount(e.currentTarget.value.slice(0, e.currentTarget.selectionStart))
        setPopoverLine(caret)
        onActiveStepChange(byLine?.[caret - 1]?.run?.runStep ?? null)
    }
    return (
        <div className="mb-3">
            <div data-testid="build-order-editor" className={styles.editor}>
                <ol data-testid="build-order-gutter" aria-hidden="true" className={styles.gutter}>
                    {Array.from({ length: rowCount }, (_, i) => (
                        <li
                            key={i}
                            data-testid="build-order-line-number"
                            data-line={i + 1}
                            data-error={errorLines.includes(i + 1) ? 'true' : undefined}
                        >
                            {i + 1}
                        </li>
                    ))}
                </ol>
                {byLine !== null || searchMarks !== null ? (
                    <ol data-testid="build-order-annotations" aria-hidden="true" className={styles.annotations}>
                        {Array.from({ length: rowCount }, (_, i) => {
                            const annotation = byLine?.[i] ?? null
                            const runStep = annotation?.run?.runStep
                            return (
                                <AnnotationLine
                                    key={i}
                                    line={i + 1}
                                    annotation={annotation}
                                    mark={searchMarks?.[i] ?? null}
                                    stale={annotations?.stale ?? false}
                                    active={activeStep !== null && runStep === activeStep}
                                    markPopover={popoverLine === i + 1}
                                    textarea={textareaRef}
                                    onActiveStepChange={onActiveStepChange}
                                    onPopoverLineChange={setPopoverLine}
                                />
                            )
                        })}
                    </ol>
                ) : null}
                <textarea
                    ref={textareaRef}
                    id="build-order-text"
                    aria-labelledby={labelledBy}
                    data-testid="build-order-text"
                    className={cn('form-control font-monospace', styles.textarea)}
                    rows={Math.max(8, rowCount)}
                    wrap="off"
                    spellCheck={false}
                    value={text}
                    disabled={disabled}
                    aria-busy={disabled ? 'true' : undefined}
                    onChange={(e) => {
                        typedText.current = e.target.value
                        onChange(e.target.value)
                    }}
                    onSelect={onCaret}
                    onKeyUp={onCaret}
                    onClick={onCaret}
                    onBlur={() => {
                        setPopoverLine(null)
                        onActiveStepChange(null)
                    }}
                />
            </div>
        </div>
    )
}
