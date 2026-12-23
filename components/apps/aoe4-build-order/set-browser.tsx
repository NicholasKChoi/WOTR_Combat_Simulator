import cn from 'classnames'
import { useEffect, useRef, useState, type KeyboardEvent } from 'react'

import { BUILD_SET_LIST_QUERY_MAX_CHARS } from '../../../lib/aoe4-build-order/build-set-list'
import { CIV_IDS, CIV_NAMES, type CivId } from '../../../lib/aoe4-build-order/model'
import { listBuildSets } from './build-set-client'
import { wrapTab } from './dialog-tab-wrap'
import {
    NO_MATCH_TEXT,
    NO_PAGES,
    TRUNCATED_NOTE,
    applyPage,
    browseNotices,
    civLabels,
    memberLabel,
    openMessage,
    visibleRows,
    type BrowseOpenOutcome,
    type BrowseView,
    type ListedPages,
} from './set-browser-model'
import styles from './set-browser.module.css'

const NAME_DEBOUNCE_MS = 300

export interface SetBrowserProps {
    mySetIds: ReadonlySet<string>
    busy: boolean
    onOpenSet: (id: string) => Promise<BrowseOpenOutcome>
}

interface ListRequest {
    q: string
    civ: CivId | ''
    cursor?: string
}

const formatDate = (iso: string): string => {
    const date = new Date(iso)
    return Number.isNaN(date.getTime()) ? iso : date.toLocaleDateString()
}

export function SetBrowser({ mySetIds, busy, onOpenSet }: SetBrowserProps) {
    const dialogRef = useRef<HTMLDialogElement>(null)
    const nameRef = useRef<HTMLInputElement>(null)
    const abortRef = useRef<AbortController | null>(null)
    const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null)
    const lastRequest = useRef<ListRequest>({ q: '', civ: '' })
    const [name, setName] = useState('')
    const [civ, setCiv] = useState<CivId | ''>('')
    const [pages, setPages] = useState<ListedPages>(NO_PAGES)
    const [inFlight, setInFlight] = useState(false)
    const [failure, setFailure] = useState<BrowseView['failure']>(null)
    const [opening, setOpening] = useState(false)
    const [openFailure, setOpenFailure] = useState<string | null>(null)

    function cancelPending() {
        if (timerRef.current !== null) clearTimeout(timerRef.current)
        timerRef.current = null
        abortRef.current?.abort()
        abortRef.current = null
    }

    useEffect(() => cancelPending, [])

    function fetchPage(request: ListRequest) {
        cancelPending()
        lastRequest.current = request
        const controller = new AbortController()
        abortRef.current = controller
        if (request.cursor === undefined) setPages(NO_PAGES)
        setInFlight(true)
        setFailure(null)
        void listBuildSets({ q: request.q, civ: request.civ === '' ? undefined : request.civ, cursor: request.cursor }, controller.signal).then((result) => {
            if (controller.signal.aborted) return
            abortRef.current = null
            setInFlight(false)
            if (result.ok) setPages((current) => applyPage(current, result.response, request.cursor))
            else setFailure({ status: result.status, message: result.message })
        })
    }

    function open() {
        setName('')
        setCiv('')
        setOpening(false)
        setOpenFailure(null)
        dialogRef.current?.showModal()
        nameRef.current?.focus()
        fetchPage({ q: '', civ: '' })
    }

    function onNameChange(value: string) {
        setName(value)
        cancelPending()
        setInFlight(true)
        timerRef.current = setTimeout(() => fetchPage({ q: value, civ }), NAME_DEBOUNCE_MS)
    }

    function onNameKey(event: KeyboardEvent<HTMLInputElement>) {
        if (event.key !== 'Enter') return
        event.preventDefault()
        fetchPage({ q: name, civ })
    }

    function onCivChange(value: CivId | '') {
        setCiv(value)
        fetchPage({ q: name, civ: value })
    }

    async function openRow(id: string) {
        setOpening(true)
        setOpenFailure(null)
        const outcome = await onOpenSet(id)
        setOpening(false)
        if (outcome === 'opened') dialogRef.current?.close()
        else setOpenFailure(openMessage(outcome))
    }

    const rows = visibleRows(pages.rows, mySetIds)
    const notices = browseNotices({ shownCount: rows.length, nextCursor: pages.nextCursor, truncated: pages.truncated, inFlight, failure })

    return (
        <>
            <button type="button" data-testid="browse-sets" aria-haspopup="dialog" className="btn btn-outline-secondary" disabled={busy} onClick={open}>
                Browse sets
            </button>
            <dialog
                ref={dialogRef}
                data-testid="set-browser"
                aria-labelledby="set-browser-title"
                className={styles.dialog}
                onKeyDown={wrapTab}
                onClose={() => {
                    cancelPending()
                    setInFlight(false)
                }}
            >
                <h2 id="set-browser-title" className="h4">
                    Browse sets
                </h2>
                <div className={styles.filters}>
                    <div className={styles.field}>
                        <label htmlFor="set-browser-name">Name</label>
                        <input
                            ref={nameRef}
                            id="set-browser-name"
                            data-testid="set-browser-name"
                            className="form-control"
                            type="text"
                            maxLength={BUILD_SET_LIST_QUERY_MAX_CHARS}
                            value={name}
                            onChange={(e) => onNameChange(e.target.value)}
                            onKeyDown={onNameKey}
                        />
                    </div>
                    <div className={styles.field}>
                        <label htmlFor="set-browser-civ">Civ</label>
                        <select
                            id="set-browser-civ"
                            data-testid="set-browser-civ"
                            className="form-select"
                            value={civ}
                            onChange={(e) => onCivChange(e.target.value as CivId | '')}
                        >
                            <option value="">Any civ</option>
                            {CIV_IDS.map((id) => (
                                <option key={id} value={id}>
                                    {CIV_NAMES[id]}
                                </option>
                            ))}
                        </select>
                    </div>
                </div>
                <div data-testid="set-browser-results" aria-busy={inFlight ? 'true' : 'false'} className={styles.results}>
                    {inFlight ? (
                        <p data-testid="set-browser-loading" role="status" className="text-body-secondary">
                            Loading sets...
                        </p>
                    ) : null}
                    {notices.truncated ? (
                        <p data-testid="set-browser-truncated" className="text-body-secondary">
                            {TRUNCATED_NOTE}
                        </p>
                    ) : null}
                    <ul className={cn('list-group', styles.rows)}>
                        {rows.map((row) => (
                            <li key={row.id} data-testid="set-browser-row" className={cn('list-group-item', styles.row)}>
                                <div className={styles.rowText}>
                                    <strong>{row.name}</strong>
                                    <span>{row.members.map((member) => memberLabel(member.name)).join(', ')}</span>
                                    <span className="text-body-secondary">
                                        {civLabels(row.civs)} - updated {formatDate(row.updatedAt)}
                                    </span>
                                </div>
                                <button
                                    type="button"
                                    data-testid="set-browser-open"
                                    className="btn btn-outline-primary btn-sm"
                                    disabled={opening}
                                    aria-label={`Open ${row.name}`}
                                    onClick={() => void openRow(row.id)}
                                >
                                    Open
                                </button>
                            </li>
                        ))}
                    </ul>
                    {notices.empty ? (
                        <p data-testid="set-browser-empty" role="status">
                            {NO_MATCH_TEXT}
                        </p>
                    ) : null}
                    {notices.error !== null ? (
                        <div data-testid="set-browser-error" role="alert" className="text-danger">
                            <p>{notices.error.text}</p>
                            {notices.error.retry ? (
                                <button type="button" data-testid="set-browser-retry" className="btn btn-outline-danger btn-sm" onClick={() => fetchPage(lastRequest.current)}>
                                    Retry
                                </button>
                            ) : null}
                        </div>
                    ) : null}
                    {notices.more ? (
                        <button
                            type="button"
                            data-testid="set-browser-more"
                            className="btn btn-outline-secondary btn-sm"
                            disabled={opening || inFlight}
                            onClick={() => fetchPage({ q: lastRequest.current.q, civ: lastRequest.current.civ, cursor: pages.nextCursor ?? undefined })}
                        >
                            More
                        </button>
                    ) : null}
                </div>
                {openFailure !== null ? (
                    <p data-testid="set-browser-open-error" role="alert" className="text-danger">
                        {openFailure}
                    </p>
                ) : null}
                <button type="button" data-testid="set-browser-close" className="btn btn-secondary" onClick={() => dialogRef.current?.close()}>
                    Close
                </button>
            </dialog>
        </>
    )
}
