import cn from 'classnames'
import { type KeyboardEvent, useEffect, useRef, useState } from 'react'

import { BUILD_SET_MAX_MEMBERS, type BuildSetRequest } from '../../../lib/aoe4-build-order/build-sets'
import { SAVED_NAME_MAX_CHARS } from '../../../lib/aoe4-build-order/saved-builds'
import { entryLabel, type LibraryEntry } from './build-library'
import { validBuildName } from './name-form'
import styles from './workbench.module.css'

export type SetFormKind = 'new' | 'edit'

export const NO_PICK = ''
const UNAVAILABLE_BUILD = 'Unavailable build'
const SLOTS = Array.from({ length: BUILD_SET_MAX_MEMBERS }, (_, i) => i + 1)
const GROUP_NAMES: Record<SetFormKind, string> = { new: 'New set', edit: 'Edit set' }

export interface MemberOption {
    id: string
    label: string
}

export interface CurrentMember {
    id: string
    name: string | null
}

export function setRequest(name: string, picks: readonly string[]): BuildSetRequest {
    return { name: name.trim(), members: picks.filter((id) => id !== NO_PICK) }
}

export function canSaveSet(name: string, picks: readonly string[], inFlight: boolean): boolean {
    const { members } = setRequest(name, picks)
    return !inFlight && validBuildName(name) && (picks[0] ?? NO_PICK) !== NO_PICK && new Set(members).size === members.length
}

export function sameMembers(a: readonly string[], b: readonly string[]): boolean {
    return a.length === b.length && a.every((id, i) => id === b[i])
}

export function disabledOptionIds(picks: readonly string[], slot: number): Set<string> {
    return new Set(picks.filter((id, i) => i !== slot && id !== NO_PICK))
}

export function memberOptions(entries: readonly LibraryEntry[], current: readonly CurrentMember[]): MemberOption[] {
    const named = entries.filter((entry): entry is LibraryEntry & { id: string } => (entry.kind === 'mine' || entry.kind === 'shared') && entry.id !== null)
    const ordered = [...named.filter((entry) => entry.kind === 'mine'), ...named.filter((entry) => entry.kind === 'shared')]
    const options = new Map<string, MemberOption>()
    for (const entry of ordered) if (!options.has(entry.id)) options.set(entry.id, { id: entry.id, label: entryLabel(entry, false) })
    for (const member of current) if (!options.has(member.id)) options.set(member.id, { id: member.id, label: member.name ?? UNAVAILABLE_BUILD })
    return [...options.values()]
}

interface SetFormProps {
    kind: SetFormKind
    initialName: string
    initialPicks: readonly string[]
    options: readonly MemberOption[]
    busy: boolean
    error: string | null
    onSubmit: (request: BuildSetRequest) => void
    onCancel: () => void
}

export function SetForm({ kind, initialName, initialPicks, options, busy, error, onSubmit, onCancel }: SetFormProps) {
    const [name, setName] = useState(initialName)
    const [picks, setPicks] = useState(() => SLOTS.map((_, i) => initialPicks[i] ?? NO_PICK))
    const nameInput = useRef<HTMLInputElement>(null)
    const valid = validBuildName(name)
    const enabled = canSaveSet(name, picks, busy)

    useEffect(() => {
        nameInput.current?.focus()
        nameInput.current?.select()
    }, [])

    function submit() {
        if (enabled) onSubmit(setRequest(name, picks))
    }

    function onNameKey(e: KeyboardEvent<HTMLInputElement>) {
        if (e.key !== 'Enter') return
        e.preventDefault()
        submit()
    }

    return (
        <div
            role="group"
            aria-label={GROUP_NAMES[kind]}
            data-testid="set-form"
            className={styles.copyForm}
            onKeyDown={(e) => {
                if (e.key !== 'Escape') return
                e.preventDefault()
                onCancel()
            }}
        >
            <div className={styles.copyNameField}>
                <input
                    ref={nameInput}
                    type="text"
                    data-testid="set-name"
                    aria-label="Set name"
                    className={cn('form-control', !valid && 'is-invalid')}
                    value={name}
                    aria-invalid={valid ? undefined : 'true'}
                    onChange={(e) => setName(e.target.value)}
                    onKeyDown={onNameKey}
                />
                {valid ? null : <div className="invalid-feedback">{`Enter a name of 1 to ${SAVED_NAME_MAX_CHARS} characters.`}</div>}
            </div>
            {SLOTS.map((slot, i) => {
                const taken = disabledOptionIds(picks, i)
                return (
                    <select
                        key={slot}
                        data-testid={`set-member-${slot}`}
                        aria-label={`Build ${slot}`}
                        className={cn('form-select', styles.setMemberSelect)}
                        value={picks[i]}
                        onChange={(e) => setPicks((current) => current.map((pick, j) => (j === i ? e.target.value : pick)))}
                    >
                        <option value={NO_PICK}>{i === 0 ? 'Choose a build' : 'None'}</option>
                        {options.map((option) => (
                            <option key={option.id} value={option.id} disabled={taken.has(option.id)}>
                                {option.label}
                            </option>
                        ))}
                    </select>
                )
            })}
            <button type="button" data-testid="set-save" className="btn btn-primary" disabled={!enabled} onClick={submit}>
                Save set
            </button>
            <button type="button" data-testid="set-cancel" className="btn btn-outline-secondary" onClick={onCancel}>
                Cancel
            </button>
            {options.length === 0 ? (
                <p data-testid="set-form-empty" className={cn(styles.saveNotice, styles.setFormLine)}>
                    There is no saved build to put in a set. Save a build first.
                </p>
            ) : null}
            {error !== null ? (
                <p data-testid="set-form-error" role="alert" className={cn('text-danger', styles.saveError, styles.setFormLine)}>
                    {error}
                </p>
            ) : null}
        </div>
    )
}
