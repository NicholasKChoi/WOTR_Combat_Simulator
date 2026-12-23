import cn from 'classnames'
import { Fragment, useEffect, useRef, useState, type ReactNode } from 'react'

import { formatMinSec } from '../../../lib/aoe4-build-order/format-time'
import { searchLineMarks } from '../../../lib/aoe4-build-order/search/search-marks'
import type { SearchLineMark } from '../../../lib/aoe4-build-order/search/search-marks'
import { SPEND_CATEGORIES, combinationCount, holeUses, readSearchDirectives } from '../../../lib/aoe4-build-order/search/template'
import type { TemplateIssue } from '../../../lib/aoe4-build-order/search/template'
import {
    DEFAULT_SEARCH_FORM,
    bodyIssueMessage,
    composeSearchTemplate,
    importSearchDirectives,
    tidy,
    locateTemplateIssue,
    type SearchForm,
    type TemplateIssueLocation,
} from '../../../lib/aoe4-build-order/search/template-form'
import type { HoleScores } from '../../../lib/aoe4-build-order/search/hole-scores'
import type { SearchProgress } from '../../../lib/aoe4-build-order/search/worker-protocol'
import { COULD_NOT_START_MESSAGE, createSearchRun, initialSearchRunState, type SearchRunController, type SearchRunState, type SearchRunTemplate } from './search-run'
import styles from './search-panel.module.css'
import { searchTableModel, type SearchStop } from './search-table-model'
import { readSearchTemplate, writeSearchTemplate } from './search-template-storage'
import { browserStorage } from './browser-storage'

export const MAX_HOLES = 16
const DEFAULT_DURATION_TEXT = DEFAULT_SEARCH_FORM.durationText
const TEMPLATE_WRITE_DELAY_MS = 500

export function initialTemplate(stored: string | null, text: string, durationSeconds: number | null): { form: SearchForm; body: string } {
    if (stored !== null) {
        const { form, body } = importSearchDirectives(DEFAULT_SEARCH_FORM, stored)
        return { form, body }
    }
    return { form: { ...DEFAULT_SEARCH_FORM, durationText: durationSeconds === null ? DEFAULT_DURATION_TEXT : formatMinSec(durationSeconds) }, body: text }
}

export function addHole(form: SearchForm): SearchForm {
    return { ...form, holes: [...form.holes, { name: '', values: '', start: '' }] }
}

export function removeHole(form: SearchForm, index: number): SearchForm {
    return { ...form, holes: form.holes.filter((_, i) => i !== index) }
}

type TextField = 'durationText' | 'scoreTimes' | 'floatWeight' | 'floatFrom' | 'floatTo' | 'stallSeconds' | 'budget' | 'seed' | 'name'
type FormField = keyof SearchForm | 'hole'

const TEXT_FIELD_LABELS: Record<TextField, string> = {
    durationText: 'Duration (m:ss)',
    scoreTimes: 'Score times (m:ss, separated by spaces or commas)',
    floatWeight: 'Float weight',
    floatFrom: 'Float from (m:ss)',
    floatTo: 'Float to (m:ss)',
    stallSeconds: 'Stall (seconds)',
    budget: 'Budget (candidates)',
    seed: 'Seed',
    name: 'Name',
}
const FIELD_NAMES: Record<FormField, string> = { ...TEXT_FIELD_LABELS, holes: 'Holes', hole: 'Holes', category: 'Score category', ageBy: 'Age deadlines' }
const AGES = [2, 3, 4] as const

interface Marks {
    fields: Set<FormField>
    holes: Set<number>
    bodyLines: Set<number>
}

interface ListedIssue {
    key: string
    text: string
    location: TemplateIssueLocation
}

function listIssues(run: SearchRunState, moveIssues: readonly TemplateIssue[]): ListedIssue[] {
    const moved = moveIssues.map((issue, i): ListedIssue => ({ key: `move-${i}`, text: `line ${issue.line}: ${issue.message}`, location: { where: 'body', line: issue.line } }))
    if (run.status !== 'issues') return moved
    const located = run.issues.map((issue, i): ListedIssue => {
        const location = locateTemplateIssue(issue, run.formLines, run.form)
        const text = location.where === 'body' ? `line ${location.line}: ${bodyIssueMessage(issue, run.formLines)}` : `${fieldName(location)}: ${bodyIssueMessage(issue, run.formLines)}`
        return { key: `issue-${i}`, text, location }
    })
    return [...moved, ...located]
}

function fieldName(location: Extract<TemplateIssueLocation, { where: 'form' }>): string {
    return location.hole === undefined ? FIELD_NAMES[location.field] : `Hole ${location.hole + 1}`
}

function marksOf(issues: readonly ListedIssue[]): Marks {
    const marks: Marks = { fields: new Set(), holes: new Set(), bodyLines: new Set() }
    for (const { location } of issues) {
        if (location.where === 'body') marks.bodyLines.add(location.line)
        else if (location.hole !== undefined) marks.holes.add(location.hole)
        else marks.fields.add(location.field)
    }
    return marks
}

export interface CombinationSummary {
    text: string
    fits: boolean
}

const EXPONENT_FORM_ABOVE = 1e15

/** The combination count as text (thousands separators, `e` form above 1e15, `—` for null) and whether it fits an integer budget text. */
export function combinationSummary(count: number | null, budgetText: string): CombinationSummary {
    if (count === null) return { text: '—', fits: false }
    const countText = count > EXPONENT_FORM_ABOVE ? count.toExponential(2) : count.toLocaleString('en-US')
    const budget = budgetText.trim()
    if (!/^\d+$/.test(budget) || count > Number(budget)) return { text: countText, fits: false }
    return { text: `${countText}, every combination fits in the budget of ${budget.replace(/^0+(?=\d)/, '')}`, fits: true }
}

const useCountText = (count: number) => `${count} ${count === 1 ? 'use' : 'uses'}`

const invalid = (flag: boolean) => (flag ? ('true' as const) : undefined)
const shown = (value: number) => String(Math.round(value * 100) / 100)

interface KeptRun {
    progress: SearchProgress
    template: SearchRunTemplate
}

function keptRun(run: SearchRunState): KeptRun | null {
    if (run.status === 'running' || run.status === 'done' || run.status === 'stopped') return run
    return run.status === 'failed' && run.progress !== null && run.template !== null ? { progress: run.progress, template: run.template } : null
}

/** What Apply and Add to set send: the best row's text and the marks for it, read from the run's own template and not from the form as edited since. */
export function bestApplication(run: SearchRunState) {
    const kept = keptRun(run)
    const best = kept?.progress.best[0]
    if (kept === null || best === undefined) return null
    const { template } = kept
    const marks = searchLineMarks({ body: template.body, formLines: template.formLines, lineMap: best.lineMap, point: best.candidate.point, holes: template.form.holes })
    return { text: best.text, durationSeconds: template.durationSeconds, name: template.name, marks }
}

function stoppedByOf(run: SearchRunState): SearchStop | undefined {
    return run.status === 'done' || run.status === 'stopped' ? run.stoppedBy : undefined
}

function statusText(run: SearchRunState): string | null {
    if (run.status !== 'failed') return null
    return run.message === COULD_NOT_START_MESSAGE ? run.message : `The search failed: ${run.message}`
}

type HoleUseMap = ReturnType<typeof holeUses>

export interface SearchPanelViewProps {
    form: SearchForm
    body: string
    run: SearchRunState
    moveIssues: readonly TemplateIssue[]
    focusedHole: number | null
    addToSet: { adding: boolean; message: string | null }
    onFormChange: (form: SearchForm) => void
    onFocusedHoleChange: (index: number | null) => void
    onBodyChange: (body: string) => void
    onMoveLines: () => void
    onCopyBuild: () => void
    onRun: () => void
    onStop: () => void
    onApply: (text: string, durationSeconds: number, marks: (SearchLineMark | null)[]) => void
    onAddToSet: (text: string, durationSeconds: number, name: string, marks: (SearchLineMark | null)[]) => void
}

export function SearchPanelView(props: SearchPanelViewProps) {
    const { form, run, moveIssues, addToSet, onFormChange } = props
    const issues = listIssues(run, moveIssues)
    const marks = marksOf(issues)
    const uses = holeUses(props.body)
    const set = (patch: Partial<SearchForm>) => onFormChange({ ...form, ...patch })
    const textField = (field: TextField, note?: ReactNode) => (
        <div key={field} data-testid={field === 'durationText' ? 'search-duration' : undefined}>
            <label htmlFor={`search-${field}`} className="form-label mb-1">
                {TEXT_FIELD_LABELS[field]}
            </label>
            <input
                id={`search-${field}`}
                data-testid={`search-${field}`}
                className="form-control form-control-sm"
                value={form[field]}
                aria-invalid={invalid(marks.fields.has(field))}
                onChange={(event) => set({ [field]: event.target.value })}
            />
            {note}
        </div>
    )
    return (
        <section data-testid="search-panel" className={styles.panel}>
            <div className={styles.fields}>
                {textField('durationText')}
                <div>
                    <label htmlFor="search-category" className="form-label mb-1">
                        {FIELD_NAMES.category}
                    </label>
                    <select
                        id="search-category"
                        data-testid="search-category"
                        className="form-select form-select-sm"
                        value={form.category}
                        aria-invalid={invalid(marks.fields.has('category'))}
                        onChange={(event) => set({ category: event.target.value as SearchForm['category'] })}
                    >
                        {SPEND_CATEGORIES.map((category) => (
                            <option key={category} value={category}>
                                {category}
                            </option>
                        ))}
                    </select>
                </div>
                {(['scoreTimes', 'floatWeight', 'floatFrom', 'floatTo'] as const).map((field) => textField(field))}
                {AGES.map((age) => (
                    <div key={age}>
                        <label htmlFor={`search-age-${age}`} className="form-label mb-1">
                            {`Age ${age} by (m:ss, blank for none)`}
                        </label>
                        <input
                            id={`search-age-${age}`}
                            data-testid={`search-age-${age}`}
                            className="form-control form-control-sm"
                            value={form.ageBy[age]}
                            aria-invalid={invalid(marks.fields.has('ageBy'))}
                            onChange={(event) => set({ ageBy: { ...form.ageBy, [age]: event.target.value } })}
                        />
                    </div>
                ))}
                {(['stallSeconds', 'budget', 'seed', 'name'] as const).map((field) => textField(field, field === 'budget' ? <Combinations form={form} /> : undefined))}
            </div>
            <HoleRows {...props} marks={marks} uses={uses} />
            <TemplateBody {...props} marks={marks} uses={uses} />
            <RunControls {...props} />
            {issues.length > 0 ? (
                <ul data-testid="search-issues" role="alert" className="alert alert-danger mt-2 mb-0">
                    {issues.map((issue) => (
                        <li key={issue.key} data-testid="search-issue">
                            {issue.text}
                        </li>
                    ))}
                </ul>
            ) : null}
            {addToSet.message === null ? null : (
                <div data-testid="search-add-message">
                    <p data-testid="search-add-to-set-message" role="status" className="mt-2 mb-0">
                        {addToSet.message}
                    </p>
                </div>
            )}
            <ResultTable run={run} />
        </section>
    )
}

function Combinations({ form }: { form: SearchForm }) {
    const { text, fits } = combinationSummary(combinationCount(form.holes.map((hole) => hole.values)), form.budget)
    return (
        <div className="form-text mt-1">
            Combinations: <span data-testid="search-combinations" data-fits={fits ? 'true' : undefined}>{text}</span>
        </div>
    )
}

function HoleValueScores({ scores }: { scores: HoleScores[number] | undefined }) {
    if (scores === undefined) return null
    const top = Math.max(...scores.values.map(({ best }) => best ?? -Infinity))
    return (
        <ul data-testid="search-hole-scores" className={styles.holeScores}>
            {scores.values.map(({ value, best }) => {
                const emphasised = best !== null && best === top
                return (
                    <li key={value} data-testid="search-hole-score" data-value={value} data-top={invalid(emphasised)} className={cn(styles.holeScore, emphasised && styles.topScore)}>
                        {`${value}: ${best === null ? '—' : shown(best)}`}
                    </li>
                )
            })}
        </ul>
    )
}

function HoleRows({ form, run, onFormChange, onFocusedHoleChange, marks, uses }: SearchPanelViewProps & { marks: Marks; uses: HoleUseMap }) {
    const holeScores = keptRun(run)?.progress.holeScores ?? []
    const setRow = (index: number, key: 'name' | 'values' | 'start', value: string) =>
        onFormChange({ ...form, holes: form.holes.map((hole, i) => (i === index ? { ...hole, [key]: value } : hole)) })
    return (
        <div className="mt-3">
            <div className="form-label d-block mb-1">Holes</div>
            <p data-testid="search-holes-hint" className="form-text mt-0 mb-2">
                A hole is a number the search tries values for. Write it as {'{NAME}'} (its name in braces) in the template body. Copy build into the template does not add holes.
            </p>
            <div role="group" aria-label="Holes" data-testid="search-holes" aria-invalid={invalid(marks.fields.has('holes'))}>
                {form.holes.length === 0 ? (
                    <p data-testid="search-holes-empty" className="text-body-secondary mb-2">
                        No holes yet. Add one to search over a number.
                    </p>
                ) : (
                    <div data-testid="search-holes-labels" className={cn(styles.holeRow, 'form-text')} aria-hidden="true">
                        <span>Name</span>
                        <span>
                            <span>Values</span> <span className={styles.example}>(e.g. 6..25)</span>
                        </span>
                        <span>Start</span>
                        <span />
                        <span />
                    </div>
                )}
                {form.holes.map((hole, i) => (
                    <Fragment key={i}>
                        <div
                            data-testid="search-hole"
                            className={styles.holeRow}
                            onFocus={() => onFocusedHoleChange(i)}
                            onBlur={() => onFocusedHoleChange(null)}
                        >
                            {(['name', 'values', 'start'] as const).map((key) => (
                                <input
                                    key={key}
                                    data-testid={`search-hole-${key}`}
                                    className="form-control form-control-sm"
                                    aria-label={`Hole ${i + 1} ${key === 'name' ? 'name' : key === 'values' ? 'values (5..10, 4..24 step 2 or 0,240,300)' : 'start value (blank for the first)'}`}
                                    value={hole[key]}
                                    aria-invalid={invalid(marks.holes.has(i))}
                                    onChange={(event) => setRow(i, key, event.target.value)}
                                />
                            ))}
                            <span data-testid="search-hole-uses" className={styles.uses}>
                                {hole.name.trim() === '' ? null : useCountText(uses.get(hole.name.trim())?.count ?? 0)}
                            </span>
                            <button
                                type="button"
                                data-testid="search-hole-remove"
                                className="btn btn-outline-secondary btn-sm"
                                aria-label={`Remove hole ${i + 1}`}
                                onClick={() => {
                                    onFocusedHoleChange(null)
                                    onFormChange(removeHole(form, i))
                                }}
                            >
                                Remove
                            </button>
                        </div>
                        <HoleValueScores scores={holeScores.find(({ name }) => name === tidy(hole.name))} />
                    </Fragment>
                ))}
            </div>
            <button type="button" data-testid="search-add-hole" className="btn btn-outline-secondary btn-sm" disabled={form.holes.length >= MAX_HOLES} onClick={() => onFormChange(addHole(form))}>
                Add hole
            </button>
        </div>
    )
}

function TemplateBody({ body, form, focusedHole, onBodyChange, onMoveLines, onCopyBuild, marks, uses }: SearchPanelViewProps & { marks: Marks; uses: HoleUseMap }) {
    const lineCount = body.split('\n').length
    const focusedName = focusedHole === null ? '' : (form.holes[focusedHole]?.name.trim() ?? '')
    const useLines = new Set(uses.get(focusedName)?.lines)
    return (
        <div className="mt-3">
            <button type="button" data-testid="search-move-lines" className="btn btn-outline-secondary btn-sm mb-2" disabled={readSearchDirectives(body).directives.length === 0} onClick={onMoveLines}>
                Move #search lines to the form
            </button>
            <label htmlFor="search-body" className="form-label d-block mb-1">
                Template
            </label>
            <div className={styles.bodyBox}>
                <div data-testid="search-body-gutter" data-invalid={invalid(marks.bodyLines.size > 0)} className={styles.gutter} aria-hidden="true">
                    {Array.from({ length: lineCount }, (_, i) => (
                        <span
                            key={i}
                            data-issue={invalid(marks.bodyLines.has(i + 1))}
                            data-hole-use={invalid(useLines.has(i + 1))}
                            className={cn(styles.gutterLine, useLines.has(i + 1) && styles.gutterHoleUse, marks.bodyLines.has(i + 1) && styles.gutterIssue)}
                        >
                            {i + 1}
                        </span>
                    ))}
                </div>
                <textarea
                    id="search-body"
                    data-testid="search-body"
                    className={styles.body}
                    wrap="off"
                    spellCheck={false}
                    value={body}
                    aria-invalid={invalid(marks.bodyLines.size > 0)}
                    onChange={(event) => onBodyChange(event.target.value)}
                />
            </div>
            <button type="button" data-testid="search-copy-build" className="btn btn-outline-secondary btn-sm mt-2" onClick={onCopyBuild}>
                Copy build into the template
            </button>
        </div>
    )
}

function applyBest(run: SearchRunState, onApply: SearchPanelViewProps['onApply']) {
    const apply = bestApplication(run)
    if (apply !== null) onApply(apply.text, apply.durationSeconds, apply.marks)
}

function RunControls({ run, addToSet, onRun, onStop, onApply, onAddToSet }: SearchPanelViewProps) {
    const hasBest = (keptRun(run)?.progress.best.length ?? 0) > 0
    const status = statusText(run)
    return (
        <div className="mt-3">
            {run.status === 'running' ? (
                <button type="button" data-testid="search-stop" className="btn btn-outline-danger btn-sm me-2" onClick={onStop}>
                    Stop
                </button>
            ) : (
                <button type="button" data-testid="search-run" className="btn btn-primary btn-sm me-2" onClick={onRun}>
                    Run
                </button>
            )}
            <button type="button" data-testid="search-apply" className="btn btn-outline-primary btn-sm me-2" disabled={!hasBest} onClick={() => applyBest(run, onApply)}>
                Apply
            </button>
            <button
                type="button"
                data-testid="search-add-to-set"
                className="btn btn-outline-primary btn-sm"
                disabled={!hasBest || addToSet.adding}
                onClick={() => {
                    const apply = bestApplication(run)
                    if (apply !== null) onAddToSet(apply.text, apply.durationSeconds, apply.name, apply.marks)
                }}
            >
                {addToSet.adding ? 'Adding…' : 'Add to set'}
            </button>
            {status === null ? null : (
                <p data-testid="search-status" role="status" className="mt-2 mb-0">
                    {status}
                </p>
            )}
        </div>
    )
}

function ResultTable({ run }: { run: SearchRunState }) {
    const kept = keptRun(run)
    if (kept === null) return null
    const model = searchTableModel(kept.progress, kept.template.form, stoppedByOf(run))
    const first = model.rows[0]
    return (
        <div data-testid="search-results" className="mt-3">
            <p data-testid="search-summary" className="mb-1">
                {model.summary}
            </p>
            {model.stopReason === null ? null : (
                <p data-testid="search-stop-reason" className="mb-1">
                    {model.stopReason}
                </p>
            )}
            {model.rejections.length === 0 ? null : (
                <ul data-testid="search-rejections" className="list-inline mb-2">
                    {model.rejections.map(({ kind, text }) => (
                        <li key={kind} data-kind={kind} className="list-inline-item">
                            {text}
                        </li>
                    ))}
                </ul>
            )}
            {first === undefined ? (
                <p data-testid="search-empty">{model.emptyText}</p>
            ) : (
                <div className={styles.tableScroll}>
                    <table data-testid="search-table" className="table table-sm">
                        <thead>
                            <tr>
                                <th>Rank</th>
                                {first.holes.map(({ name }) => (
                                    <th key={name}>{name}</th>
                                ))}
                                <th>Score</th>
                                {first.spend.map(({ header }) => (
                                    <th key={header}>{header}</th>
                                ))}
                                <th>Float penalty</th>
                                {first.ages.map(({ header }) => (
                                    <th key={header}>{header}</th>
                                ))}
                            </tr>
                        </thead>
                        <tbody>
                            {model.rows.map((row) => (
                                <tr key={row.rank} data-testid="search-row">
                                    <td>{row.rank}</td>
                                    {row.holes.map(({ name, value }) => (
                                        <td key={name} className={styles.number}>
                                            {value}
                                        </td>
                                    ))}
                                    <td className={styles.number}>{shown(row.score)}</td>
                                    {row.spend.map(({ header, spent }) => (
                                        <td key={header} className={styles.number}>
                                            {shown(spent)}
                                        </td>
                                    ))}
                                    <td className={styles.number}>{shown(row.floatPenalty)}</td>
                                    {row.ages.map(({ header, time }) => (
                                        <td key={header} className={styles.number}>
                                            {time}
                                        </td>
                                    ))}
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            )}
        </div>
    )
}

export interface SearchPanelProps {
    text: string
    durationSeconds: number | null
    createWorker: () => Worker
    onApply: (text: string, durationSeconds: number, marks: (SearchLineMark | null)[]) => void
    onAddToSet: (text: string, durationSeconds: number, name: string, marks: (SearchLineMark | null)[]) => void
    addToSet: { adding: boolean; message: string | null }
    onRunningChange: (running: boolean) => void
}

export function SearchPanel({ text, durationSeconds, createWorker, onApply, onAddToSet, addToSet, onRunningChange }: SearchPanelProps) {
    const [initial] = useState(() => initialTemplate(readSearchTemplate(browserStorage()), text, durationSeconds))
    const [form, setForm] = useState<SearchForm>(initial.form)
    const [body, setBody] = useState(initial.body)
    const seen = useRef({ form, body })
    const [run, setRun] = useState<SearchRunState>(initialSearchRunState)
    const [moveIssues, setMoveIssues] = useState<TemplateIssue[]>([])
    const [focusedHole, setFocusedHole] = useState<number | null>(null)
    const controller = useRef<SearchRunController | null>(null)
    const createWorkerRef = useRef(createWorker)
    createWorkerRef.current = createWorker
    const running = run.status === 'running'
    const wasRunning = useRef(false)

    useEffect(() => {
        const created = createSearchRun({ createWorker: () => createWorkerRef.current() }, setRun)
        controller.current = created
        return () => created.dispose()
    }, [])

    useEffect(() => {
        if (seen.current.form === form && seen.current.body === body) return
        seen.current = { form, body }
        const timer = setTimeout(() => writeSearchTemplate(browserStorage(), composeSearchTemplate(form, body).text, new Date().toISOString()), TEMPLATE_WRITE_DELAY_MS)
        return () => clearTimeout(timer)
    }, [form, body])

    useEffect(() => {
        if (wasRunning.current === running) return
        wasRunning.current = running
        onRunningChange(running)
    }, [running, onRunningChange])

    const copyBuild = () => {
        if (body !== text && !window.confirm('Replace the template text?')) return
        setBody(text)
    }
    const moveLines = () => {
        const moved = importSearchDirectives(form, body)
        setForm(moved.form)
        setBody(moved.body)
        setMoveIssues(moved.issues)
    }
    return (
        <SearchPanelView
            form={form}
            body={body}
            run={run}
            moveIssues={moveIssues}
            focusedHole={focusedHole}
            addToSet={addToSet}
            onFormChange={setForm}
            onFocusedHoleChange={setFocusedHole}
            onBodyChange={setBody}
            onMoveLines={moveLines}
            onCopyBuild={copyBuild}
            onRun={() => {
                setMoveIssues([])
                controller.current?.start(form, body)
            }}
            onStop={() => controller.current?.stop()}
            onApply={onApply}
            onAddToSet={onAddToSet}
        />
    )
}
