import cn from 'classnames'
import type { ReactNode, RefObject } from 'react'

import type { CivId } from '../../../lib/aoe4-build-order/model'
import type { BuildSetRequest } from '../../../lib/aoe4-build-order/build-sets'
import type { CreateNamedBuildResponse, UpdateNamedBuildResponse } from '../../../lib/aoe4-build-order/named-builds'
import type { TextToBuildResult } from '../../../lib/aoe4-build-order/text-to-build'
import type { AutoRunStatus, LiveInput } from './auto-run'
import { autoRunStatusMessage } from './auto-run-status'
import { LIBRARY_GROUPS, entryLabel, groupEntries, type LibraryEntry } from './build-library'
import { CivSelect } from './civ-select'
import { SaveBuild } from './save-build'
import { SetBrowser } from './set-browser'
import type { BrowseOpenOutcome } from './set-browser-model'
import { SetForm, type MemberOption, type SetFormKind } from './set-form'
import styles from './workbench.module.css'

export type EditorView = 'text' | 'table' | 'search'

export interface SetControls {
    open: SetFormKind | null
    // Bumped to mount a fresh form even when one of the same kind is already open.
    generation?: number
    canEdit: boolean
    canForget: boolean
    onForget: () => void
    message: string | null
    unstored: boolean
    options: readonly MemberOption[]
    prefill: { name: string; picks: readonly string[] }
    onOpen: (kind: SetFormKind) => void
    onSubmit: (request: BuildSetRequest) => void
    onCancel: () => void
    mySetIds: ReadonlySet<string>
    onBrowseOpen: (id: string) => Promise<BrowseOpenOutcome>
}

interface BuildInputProps {
    entries: LibraryEntry[]
    selected: string
    edited: boolean
    onBuildSelect: (key: string) => void
    duration: string
    onDurationChange: (duration: string) => void
    durationError: string | null
    status: AutoRunStatus
    settled: LiveInput
    conversion: TextToBuildResult
    hasResult: boolean
    busy?: boolean
    civ: CivId
    civDisabled: boolean
    onCivChange: (civ: CivId) => void
    entry: LibraryEntry | undefined
    editSecret: string | null
    onCreated: (response: CreateNamedBuildResponse, input: LiveInput, name: string) => void
    onUpdated: (response: UpdateNamedBuildResponse, input: LiveInput) => void
    onRenamed: (response: UpdateNamedBuildResponse, name: string) => void
    onSubmit: () => void
    view: EditorView
    onViewChange: (view: EditorView) => void
    searchRunning?: boolean
    runBarRef: RefObject<HTMLFormElement | null>
    memberPicker?: ReactNode
    sets: SetControls
}

const VIEWS: { view: EditorView; label: string }[] = [
    { view: 'text', label: 'Text' },
    { view: 'table', label: 'Table' },
    { view: 'search', label: 'Search' },
]

export function viewLabel(view: EditorView, label: string, searchRunning: boolean): string {
    return view === 'search' && searchRunning ? `${label} (running)` : label
}

export function setFormKey(sets: Pick<SetControls, 'open' | 'generation'>): string | undefined {
    if (sets.open === null) return undefined
    return sets.generation === undefined ? sets.open : `${sets.open}-${sets.generation}`
}

export function BuildInput({ entries, selected, edited, onBuildSelect, duration, onDurationChange, durationError, status, settled, conversion, hasResult, busy = false, civ, civDisabled, onCivChange, entry, editSecret, onCreated, onUpdated, onRenamed, onSubmit, view, onViewChange, searchRunning = false, runBarRef, memberPicker, sets }: BuildInputProps) {
    return (
        <form
            ref={runBarRef}
            data-testid="run-bar"
            className={cn(styles.runBar, 'd-flex flex-wrap align-items-end gap-3 py-2 mb-3 border-bottom border-info')}
            noValidate
            onSubmit={(e) => {
                e.preventDefault()
                onSubmit()
            }}
        >
            <div className={styles.runField}>
                <label htmlFor="build-order-select">Build</label>
                <select
                    id="build-order-select"
                    data-testid="build-order-select"
                    className="form-select"
                    value={selected}
                    disabled={busy}
                    aria-busy={busy ? 'true' : undefined}
                    data-edited={edited ? 'true' : 'false'}
                    onChange={(e) => onBuildSelect(e.target.value)}
                >
                    {LIBRARY_GROUPS.map((group) => {
                        const members = groupEntries(entries, group.kind)
                        if (members.length === 0) return null
                        return (
                            <optgroup key={group.label} label={group.label}>
                                {members.map((entry) => (
                                    <option key={entry.key} value={entry.key}>
                                        {entryLabel(entry, edited && entry.key === selected)}
                                    </option>
                                ))}
                            </optgroup>
                        )
                    })}
                </select>
            </div>
            {memberPicker}
            <CivSelect civ={civ} disabled={civDisabled} onChange={onCivChange} />
            <div className={styles.runField}>
                <label htmlFor="duration-seconds">Duration (seconds)</label>
                <input
                    type="number"
                    id="duration-seconds"
                    data-testid="duration-seconds"
                    className={cn('form-control', durationError !== null && 'is-invalid')}
                    value={duration}
                    step={1}
                    disabled={busy}
                    aria-busy={busy ? 'true' : undefined}
                    aria-invalid={durationError !== null ? 'true' : undefined}
                    aria-describedby={durationError !== null ? 'duration-error' : undefined}
                    onChange={(e) => onDurationChange(e.target.value)}
                />
                {durationError !== null ? (
                    <div id="duration-error" data-testid="duration-error" className="invalid-feedback">
                        {durationError}
                    </div>
                ) : null}
            </div>
            <div className="btn-group" role="group" aria-label="Editor view">
                {VIEWS.map(({ view: option, label }) => (
                    <button
                        key={option}
                        type="button"
                        data-testid={`editor-view-${option}`}
                        aria-pressed={view === option}
                        className={cn('btn btn-outline-secondary', view === option && 'active')}
                        onClick={() => onViewChange(option)}
                    >
                        {viewLabel(option, label, searchRunning)}
                    </button>
                ))}
            </div>
            <SaveBuild
                status={status}
                settled={settled}
                conversion={conversion}
                busy={busy}
                entry={entry}
                editSecret={editSecret}
                edited={edited}
                onCreated={onCreated}
                onUpdated={onUpdated}
                onRenamed={onRenamed}
                setsUnavailable={sets.unstored}
            />
            <div data-testid="set-panel" className={cn(styles.setPanel, (sets.open !== null || sets.message !== null) && styles.setPanelOpen)}>
                <div className={styles.saveRow}>
                    <button type="button" data-testid="new-set" className="btn btn-outline-primary" disabled={busy} onClick={() => sets.onOpen('new')}>
                        New set
                    </button>
                    {sets.canEdit ? (
                        <button type="button" data-testid="edit-set" className="btn btn-outline-primary" disabled={busy} onClick={() => sets.onOpen('edit')}>
                            Edit set
                        </button>
                    ) : null}
                    {sets.canForget ? (
                        <button type="button" data-testid="forget-set" className="btn btn-outline-secondary" disabled={busy} onClick={sets.onForget}>
                            Forget
                        </button>
                    ) : null}
                    <SetBrowser mySetIds={sets.mySetIds} busy={busy} onOpenSet={sets.onBrowseOpen} />
                </div>
                {sets.open !== null ? (
                    <SetForm
                        key={setFormKey(sets)}
                        kind={sets.open}
                        initialName={sets.prefill.name}
                        initialPicks={sets.prefill.picks}
                        options={sets.options}
                        busy={busy}
                        error={sets.message}
                        onSubmit={sets.onSubmit}
                        onCancel={sets.onCancel}
                    />
                ) : sets.message !== null ? (
                    <p data-testid="set-form-error" role="alert" className={cn('text-danger', styles.saveError)}>
                        {sets.message}
                    </p>
                ) : null}
            </div>
            <button type="submit" hidden />
            <p id="auto-run-status" data-testid="auto-run-status" role="status" data-status={status} className={styles.autoRunStatus}>
                {autoRunStatusMessage(status, hasResult)}
            </p>
        </form>
    )
}
