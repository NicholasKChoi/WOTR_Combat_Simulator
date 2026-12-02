import utilStyles from '../../styles/utils.module.css'

import { useEffect, useMemo, useRef, useState } from 'react'
import type { GetStaticProps } from 'next'
import Head from 'next/head'
import { useRouter } from 'next/router'
import cn from 'classnames'

import Layout from '../../components/layout'
import { BuildInput, type EditorView, type SetControls } from '../../components/apps/aoe4-build-order/build-input'
import { BuildTextEditor } from '../../components/apps/aoe4-build-order/build-text-editor'
import { PageHelp } from '../../components/apps/aoe4-build-order/page-help'
import { IssueList } from '../../components/apps/aoe4-build-order/issue-list'
import { statusDescribesResults } from '../../components/apps/aoe4-build-order/auto-run-status'
import { buildAnnotations } from '../../components/apps/aoe4-build-order/step-annotations'
import { issueLines } from '../../components/apps/aoe4-build-order/text-lines'
import { type LiveInput, resultsStale, sameInput } from '../../components/apps/aoe4-build-order/auto-run'
import { browserStorage } from '../../components/apps/aoe4-build-order/browser-storage'
import {
    entryKey,
    entryLabel,
    isEdited,
    linkEntry,
    mineEntries,
    mySetEntries,
    namedEntry,
    runName,
    savedMineEntry,
    setEntry,
    templateEntries,
    withCreatedEntry,
    withLoadedEntry,
    withMyBuilds,
    withMySets,
    withRenamedEntry,
    type LibraryEntry,
} from '../../components/apps/aoe4-build-order/build-library'
import { type InitialBuildQuery, initialBuildQuery, nextBuildQuery } from '../../components/apps/aoe4-build-order/build-query'
import { MY_BUILDS_STORAGE_KEY, type MyBuildEntry, myBuildsAvailable, readMyBuilds } from '../../components/apps/aoe4-build-order/my-builds-storage'
import { MY_SETS_STORAGE_KEY, type MySetEntry, readMySets, upsertMySet } from '../../components/apps/aoe4-build-order/my-sets-storage'
import { loadNamedBuild } from '../../components/apps/aoe4-build-order/named-build-client'
import { createBuildSet, loadBuildSet, updateBuildSet } from '../../components/apps/aoe4-build-order/build-set-client'
import {
    chartRunList,
    currentMember,
    loadedMember,
    openBuildSet,
    setRunMembers,
    type OpenMember,
    type OpenedSet,
    type SetOpenDeps,
} from '../../components/apps/aoe4-build-order/set-open'
import { memberOptions, sameMembers, type SetFormKind } from '../../components/apps/aoe4-build-order/set-form'
import { SetMemberPicker } from '../../components/apps/aoe4-build-order/set-member-picker'
import { useSetRuns } from '../../components/apps/aoe4-build-order/use-set-runs'
import { clearStoredPin, readStoredPin, writeStoredPin } from '../../components/apps/aoe4-build-order/pin-storage'
import { ComparePanel } from '../../components/apps/aoe4-build-order/compare-panel'
import { KEY_RESULTS_PANEL_ID } from '../../components/apps/aoe4-build-order/chart-layout'
import type { RunPosition } from '../../components/apps/aoe4-build-order/chart-rows'
import { Results } from '../../components/apps/aoe4-build-order/results'
import { StepTable } from '../../components/apps/aoe4-build-order/step-table'
import { mergeExternalEdit } from '../../components/apps/aoe4-build-order/step-table-model'
import { loadSavedBuild } from '../../components/apps/aoe4-build-order/saved-build-loader'
import { postSimulation } from '../../components/apps/aoe4-build-order/simulate-client'
import { useAutoRun } from '../../components/apps/aoe4-build-order/use-auto-run'
import { useRunBarHeight } from '../../components/apps/aoe4-build-order/use-run-bar-height'
import workbenchStyles from '../../components/apps/aoe4-build-order/workbench.module.css'
import { useDiscardGuard } from '../../components/apps/aoe4-build-order/use-discard-guard'
import { useChartLayout } from '../../components/apps/aoe4-build-order/use-chart-layout'
import { WorkbenchColumns } from '../../components/apps/aoe4-build-order/workbench-columns'
import type { BuildSetRequest } from '../../lib/aoe4-build-order/build-sets'
import { listBuilds } from '../../lib/aoe4-build-order/builds'
import { loadGameData } from '../../lib/aoe4-build-order/data'
import { formatBuildOrderText, parseBuildOrderText } from '../../lib/aoe4-build-order/parse-text'
import { type BuildOrderCatalog, buildOrderCatalog } from '../../lib/aoe4-build-order/schema'
import { textToBuildOrder } from '../../lib/aoe4-build-order/text-to-build'
import type { SimulateResponse } from '../../lib/aoe4-build-order/api'
import type { CreateNamedBuildResponse, UpdateNamedBuildResponse } from '../../lib/aoe4-build-order/named-builds'

const pageTitle = 'AoE4 Build Order Simulator'
const DEFAULT_DURATION_SECONDS = 1200

interface PageProps {
    builds: { name: string; text: string }[]
    catalog: BuildOrderCatalog
}

export const getStaticProps: GetStaticProps<PageProps> = async () => ({
    props: {
        builds: listBuilds().map((order) => ({ name: order.name, text: formatBuildOrderText(order) })),
        catalog: buildOrderCatalog(loadGameData('english')),
    },
})

interface Run {
    text: string
    durationSeconds: number
    name: string
}

interface Pin extends Run {
    result: SimulateResponse
}

const LOAD_ERRORS = {
    'not-found': 'That saved build was not found. Showing the default build.',
    failed: 'That saved build could not be loaded. Showing the default build.',
}

const CHOOSE_ERRORS = {
    'not-found': 'That build was not found. The current build is unchanged.',
    failed: 'That build could not be loaded. The current build is unchanged.',
}

const SET_LOAD_ERRORS = {
    'not-found': 'That build set was not found. Showing the default build.',
    failed: 'That build set could not be loaded. Showing the default build.',
}

const SET_CHOOSE_ERRORS = {
    'not-found': 'That build set was not found. The current build is unchanged.',
    failed: 'That build set could not be loaded. The current build is unchanged.',
}

interface OpenSet {
    key: string
    members: OpenMember[]
    ids: string[]
    revision: number
    active: RunPosition
}

const NO_SETS: ReadonlySet<string> = new Set()

interface SetOpenOptions {
    preferred?: string
    mine?: readonly string[]
    onOpened?: (opened: OpenedSet) => void
}

type EntryLoad = { status: 'ok'; entry: LibraryEntry } | { status: 'not-found' } | { status: 'failed' }

function setOpenDeps(known: readonly string[] = [], refused: ReadonlySet<string> = NO_SETS): SetOpenDeps {
    const storage = browserStorage()
    const ids = (stored: readonly { id: string }[]) => new Set(stored.map((entry) => entry.id))
    const mySetIds = ids(storage === null ? [] : readMySets(storage))
    known.forEach((id) => mySetIds.add(id))
    refused.forEach((id) => mySetIds.delete(id))
    return { loadSet: loadBuildSet, loadMember: loadNamedBuild, myBuildIds: ids(storage === null ? [] : readMyBuilds(storage)), mySetIds }
}

async function loadNamedEntry(kind: 'mine' | 'shared', id: string, signal: AbortSignal): Promise<EntryLoad> {
    const loaded = await loadNamedBuild(id, signal)
    return loaded.status === 'ok' ? { status: 'ok', entry: namedEntry(kind, loaded.build) } : loaded
}

async function loadInitialEntry(query: { kind: 'named' | 'link'; id: string }, signal: AbortSignal): Promise<EntryLoad> {
    if (query.kind === 'link') {
        const loaded = await loadSavedBuild(query.id, signal)
        return loaded.status === 'ok' ? { status: 'ok', entry: linkEntry(query.id, loaded.saved) } : loaded
    }
    const storage = browserStorage()
    const mine = storage === null ? [] : readMyBuilds(storage)
    return loadNamedEntry(mine.some((build) => build.id === query.id) ? 'mine' : 'shared', query.id, signal)
}

function secretsOf(stored: readonly { id: string; editSecret: string }[]): Record<string, string> {
    return Object.fromEntries(stored.map((build) => [build.id, build.editSecret]))
}

// Another tab rewrote the stored list: its entries replace this tab's My builds, except the selected
// one, which keeps the version this tab loaded so the edited marker and Save stay as they were, but
// takes the re-read name whichever name is newer.
function withRereadMyBuilds(list: readonly LibraryEntry[], mine: readonly LibraryEntry[], selectedKey: string): LibraryEntry[] {
    const selected = list.find((entry) => entry.kind === 'mine' && entry.key === selectedKey)
    const fresh = mine.map((entry) => (entry.key === selected?.key ? { ...selected, name: entry.name } : entry))
    const kept = selected !== undefined && !mine.some((entry) => entry.key === selected.key) ? [selected] : []
    return [...list.filter((entry) => entry.kind !== 'mine'), ...kept, ...fresh]
}

function confirmDiscard(label: string): boolean {
    return window.confirm(`Discard your edits to "${label}"?`)
}

export default function AoE4BuildOrder({ builds, catalog }: PageProps) {
    const router = useRouter()
    const [entries, setEntries] = useState(() => templateEntries(builds))
    const [text, setText] = useState(builds[0]?.text ?? '')
    const [duration, setDuration] = useState(String(DEFAULT_DURATION_SECONDS))
    const [pin, setPin] = useState<Pin | null>(null)
    const [selected, setSelected] = useState(entries[0]?.key ?? '')
    const [infoExpanded, setInfoExpanded] = useState(false)
    const [view, setView] = useState<EditorView>('text')
    const [openRows, setOpenRows] = useState<boolean[]>([])
    const [initialQuery, setInitialQuery] = useState<InitialBuildQuery | null>(null)
    const [loadEnded, setLoadEnded] = useState(false)
    const [choosing, setChoosing] = useState(false)
    const [loadError, setLoadError] = useState<string | null>(null)
    const [active, setActive] = useState<{ result: SimulateResponse; step: number } | null>(null)
    const [secrets, setSecrets] = useState<Record<string, string>>({})
    const [openSet, setOpenSet] = useState<OpenSet | null>(null)
    const [mySetSecrets, setMySetSecrets] = useState<Record<string, string>>({})
    const [refusedSets, setRefusedSets] = useState<ReadonlySet<string>>(NO_SETS)
    const [setForm, setSetForm] = useState<SetFormKind | null>(null)
    const [setSaving, setSetSaving] = useState(false)
    const [setMessage, setSetMessage] = useState<string | null>(null)
    const [unstoredSetKey, setUnstoredSetKey] = useState<string | null>(null)
    const setSaveAbort = useRef<AbortController | null>(null)
    const openSetRef = useRef(openSet)
    const pinTouched = useRef(false)
    const runBarRef = useRef<HTMLFormElement>(null)
    useRunBarHeight(runBarRef)
    const chooseAbort = useRef<AbortController | null>(null)
    const initialLoadInFlight = initialQuery !== null && initialQuery.kind !== 'none' && !loadEnded
    const busy = initialLoadInFlight || choosing || setSaving
    const autoRun = useAutoRun({ text, duration, selected, catalog, hold: initialQuery === null || initialLoadInFlight })
    const { status, conversion, result, shown, settled } = autoRun
    const settledRef = useRef(settled)
    const selectedRef = useRef(selected)
    const run: Run | null = shown === null ? null : { text: shown.text, durationSeconds: shown.durationSeconds, name: runName(entries, shown.text, shown.selected) }
    const runLabel = run?.name ?? ''
    const setMembers = useMemo(() => openSet?.members.map((member) => currentMember(member, entries)) ?? null, [openSet, entries])
    const runMembers = useMemo(() => (openSet === null || setMembers === null ? [] : setRunMembers(setMembers, openSet.active)), [openSet, setMembers])
    const setRuns = useSetRuns(runMembers, catalog)
    const runList = useMemo(
        () => chartRunList(setMembers, result === null || shown === null ? null : { selected: shown.selected, name: runLabel, result }, setRuns),
        [setMembers, result, shown, runLabel, setRuns],
    )
    const selectedEntry = entries.find((entry) => entry.key === selected)
    const edited = isEdited(selectedEntry, { text, duration })
    const openSetEntry = openSet === null ? undefined : entries.find((entry) => entry.key === openSet.key)
    const openSetId = openSetEntry?.id ?? null
    const setSecret = openSetId === null || refusedSets.has(openSetId) ? null : (mySetSecrets[openSetId] ?? null)
    const editSecret = selectedEntry?.kind === 'mine' && selectedEntry.id !== null ? (secrets[selectedEntry.id] ?? null) : null
    useDiscardGuard(edited)
    const chartLayout = useChartLayout()
    const parsed = useMemo(() => parseBuildOrderText(text), [text])
    const liveSteps = parsed.ok ? parsed.order.steps : parsed.partial.order.steps
    const stale = useMemo(() => resultsStale({ status, result, shown }, { text, duration, selected }), [status, result, shown, text, duration, selected])
    const annotations = useMemo(
        () => buildAnnotations({ result, shown, live: { text, duration, selected }, liveSteps, landmarks: catalog.landmarks, stale }),
        [result, shown, text, duration, selected, liveSteps, catalog.landmarks, stale],
    )
    const onActiveStepChange = (step: number | null) => setActive(step === null || result === null ? null : { result, step })
    const activeStep =
        active !== null && active.result === result && annotations?.steps.some((s) => s.run?.runStep === active.step) ? active.step : null
    const clientIssues = conversion.ok ? [] : conversion.issues
    const rejected = status === 'rejected'

    useEffect(() => {
        let cancelled = false
        const storage = browserStorage()
        const stored = storage ? readStoredPin(storage) : null
        if (!storage || !stored) return
        const restored = textToBuildOrder(stored.text, catalog)
        if (!restored.ok) {
            clearStoredPin(storage)
            return
        }
        postSimulation(restored.order, stored.durationSeconds)
            .then(async (response) => {
                if (cancelled || pinTouched.current) return
                if (!response.ok) {
                    clearStoredPin(storage)
                    return
                }
                const result: SimulateResponse = await response.json()
                if (cancelled || pinTouched.current) return
                setPin({ result, name: stored.name, text: stored.text, durationSeconds: stored.durationSeconds })
            })
            .catch(() => {})
        return () => {
            cancelled = true
        }
    }, [])

    useEffect(() => {
        const storage = browserStorage()
        if (storage === null || !myBuildsAvailable(storage)) return
        const stored = readMyBuilds(storage)
        const sets = mySetEntries(readMySets(storage))
        setEntries((list) => withMySets(withMyBuilds(list, mineEntries(stored)), sets, null))
        setSecrets(secretsOf(stored))
        setMySetSecrets(secretsOf(readMySets(storage)))
    }, [])

    useEffect(() => {
        settledRef.current = settled
        selectedRef.current = selected
        openSetRef.current = openSet
    }, [settled, selected, openSet])

    const openSetKey = openSet?.key ?? null
    useEffect(() => {
        function reread(event: StorageEvent) {
            if (event.key !== null && event.key !== MY_SETS_STORAGE_KEY) return
            const storage = browserStorage()
            if (storage === null || !myBuildsAvailable(storage)) return
            const stored = readMySets(storage)
            const sets = mySetEntries(stored).map((entry) => (entry.id !== null && refusedSets.has(entry.id) ? { ...entry, shared: true } : entry))
            setEntries((list) => withMySets(list, sets, openSetKey))
            setMySetSecrets((known) => ({ ...known, ...secretsOf(stored) }))
        }
        window.addEventListener('storage', reread)
        return () => window.removeEventListener('storage', reread)
    }, [openSetKey, refusedSets])

    useEffect(() => {
        setSetForm(null)
    }, [selected, openSetKey])

    useEffect(() => {
        if (openSetKey === null) setSetMessage(null)
    }, [openSetKey])

    useEffect(() => {
        function reread(event: StorageEvent) {
            if (event.key !== null && event.key !== MY_BUILDS_STORAGE_KEY) return
            const storage = browserStorage()
            if (storage === null || !myBuildsAvailable(storage)) return
            const stored = readMyBuilds(storage)
            setEntries((list) => withRereadMyBuilds(list, mineEntries(stored), selected))
            setSecrets((known) => ({ ...known, ...secretsOf(stored) }))
        }
        window.addEventListener('storage', reread)
        return () => window.removeEventListener('storage', reread)
    }, [selected])

    useEffect(
        () => () => {
            chooseAbort.current?.abort()
            setSaveAbort.current?.abort()
        },
        [],
    )

    useEffect(() => {
        if (!router.isReady) return
        const query = initialBuildQuery(router.query)
        setInitialQuery(query)
        if (query.kind === 'none') return
        const controller = new AbortController()
        const loading = query.kind === 'set' ? openBuildSet(query.id, setOpenDeps(), controller.signal) : loadInitialEntry(query, controller.signal)
        void loading.then((loaded) => {
            if (controller.signal.aborted || loaded.status === 'aborted') return
            if (loaded.status === 'ok') {
                if ('set' in loaded) showSet(loaded.set)
                else showEntry(loaded.entry)
            } else {
                setLoadError((query.kind === 'set' ? SET_LOAD_ERRORS : LOAD_ERRORS)[loaded.status])
            }
            setLoadEnded(true)
        })
        return () => controller.abort()
    }, [router.isReady])

    function editText(next: string) {
        const reparsed = parseBuildOrderText(next)
        if (reparsed.ok === true) setOpenRows((flags) => mergeExternalEdit(flags, reparsed.order.steps))
        setText(next)
    }

    function replaceBuildQuery(entry: Pick<LibraryEntry, 'kind' | 'id'>) {
        router.replace({ pathname: router.pathname, query: nextBuildQuery(router.query, entry) }, undefined, { shallow: true })
    }

    function showEntry(entry: LibraryEntry) {
        const nextText = entry.loaded?.text ?? text
        const nextDuration = entry.loaded?.duration ?? duration
        setEntries((list) => withLoadedEntry(list, entry))
        setOpenSet(null)
        setSelected(entry.key)
        editText(nextText)
        setDuration(nextDuration)
        replaceBuildQuery(entry)
        return { text: nextText, duration: nextDuration, selected: entry.key }
    }

    function showMember(member: LibraryEntry & { loaded: { text: string; duration: string | null } }): LiveInput {
        const nextDuration = member.loaded.duration ?? duration
        setSelected(member.key)
        editText(member.loaded.text)
        setDuration(nextDuration)
        return { text: member.loaded.text, duration: nextDuration, selected: member.key }
    }

    function showSet(opened: OpenedSet): LiveInput {
        const active = loadedMember(opened.members, opened.active)!
        const loaded = opened.members.flatMap((member) => ('entry' in member ? [member.entry] : []))
        setEntries((list) => loaded.reduce(withLoadedEntry, withLoadedEntry(list, opened.entry)))
        setOpenSet({ key: opened.entry.key, members: opened.members, ids: opened.record.members, revision: opened.record.revision, active: opened.active })
        replaceBuildQuery(opened.entry)
        return showMember(active)
    }

    function switchMember(position: RunPosition) {
        if (openSet === null || setMembers === null || position === openSet.active) return
        const member = loadedMember(setMembers, position)
        if (member === null) return
        if (selectedEntry !== undefined && edited && !confirmDiscard(entryLabel(selectedEntry, false))) return
        setSetMessage(null)
        setOpenSet({ ...openSet, active: position })
        autoRun.flush(showMember(member))
    }

    function startChoose<T>(load: (signal: AbortSignal) => Promise<T>, finish: (loaded: T) => void) {
        const controller = new AbortController()
        chooseAbort.current = controller
        setChoosing(true)
        void load(controller.signal).then((loaded) => {
            if (controller.signal.aborted) return
            chooseAbort.current = null
            setChoosing(false)
            finish(loaded)
        })
    }

    function startOpenSet(id: string, { preferred, mine = [], onOpened }: SetOpenOptions = {}) {
        startChoose(
            (signal) => openBuildSet(id, setOpenDeps([...Object.keys(mySetSecrets), ...mine], refusedSets), signal, preferred),
            (opened) => {
                if (opened.status === 'ok') {
                    onOpened?.(opened.set)
                    autoRun.flush(showSet(opened.set))
                } else if (opened.status !== 'aborted') setLoadError(SET_CHOOSE_ERRORS[opened.status])
            },
        )
    }

    function chooseEntry(key: string, onSetOpened?: (opened: OpenedSet) => void) {
        const entry = entries.find((candidate) => candidate.key === key)
        if (entry === undefined) return
        if (selectedEntry !== undefined && edited && !confirmDiscard(entryLabel(selectedEntry, false))) {
            document.getElementById('build-order-select')?.focus()
            return
        }
        setLoadError(null)
        setSetMessage(null)
        setSaveAbort.current?.abort()
        setSaveAbort.current = null
        setSetSaving(false)
        chooseAbort.current?.abort()
        chooseAbort.current = null
        setChoosing(false)
        if (entry.kind === 'template' || entry.kind === 'link' || entry.id === null) {
            autoRun.flush(showEntry(entry))
            return
        }
        const id = entry.id
        if (entry.kind === 'set') {
            startOpenSet(id, { onOpened: onSetOpened })
            return
        }
        const kind = entry.kind
        startChoose(
            (signal) => loadNamedEntry(kind, id, signal),
            (loaded) => {
                if (loaded.status === 'ok') autoRun.flush(showEntry(loaded.entry))
                else setLoadError(CHOOSE_ERRORS[loaded.status])
            },
        )
    }

    function recordCreated(response: CreateNamedBuildResponse, input: LiveInput, name: string) {
        const entry = savedMineEntry(response.id, name, input, 1)
        setSecrets((known) => ({ ...known, [response.id]: response.editSecret }))
        const selectedBefore = selectedRef.current
        setEntries((list) => withCreatedEntry(list, entry, selectedBefore))
        if (!sameInput(input, settledRef.current)) return
        setOpenSet(null)
        setSelected(entry.key)
        autoRun.flush({ text: input.text, duration: input.duration, selected: entry.key })
        replaceBuildQuery(entry)
    }

    function recordUpdated(response: UpdateNamedBuildResponse, input: LiveInput) {
        const key = entryKey.named(response.id)
        const loaded = { text: input.text, duration: input.duration, revision: response.revision }
        setEntries((list) => list.map((entry) => (entry.key === key ? { ...entry, loaded } : entry)))
        if (selectedRef.current === key && openSetRef.current === null) replaceBuildQuery({ kind: 'mine', id: response.id })
    }

    function recordRenamed(response: UpdateNamedBuildResponse, name: string) {
        setEntries((list) => withRenamedEntry(list, response.id, name, response.revision))
        if (selectedRef.current === entryKey.named(response.id) && openSetRef.current === null) replaceBuildQuery({ kind: 'mine', id: response.id })
    }

    const discardDeclined = () => selectedEntry !== undefined && edited && !confirmDiscard(entryLabel(selectedEntry, false))

    async function sendSetWrite<T>(send: (signal: AbortSignal) => Promise<T>): Promise<T | null> {
        const controller = new AbortController()
        setSaveAbort.current = controller
        setSetSaving(true)
        setSetMessage(null)
        const outcome = await send(controller.signal)
        if (controller.signal.aborted) return null
        setSaveAbort.current = null
        setSetSaving(false)
        return outcome
    }

    function rememberSet(entry: MySetEntry): boolean {
        const storage = browserStorage()
        return storage !== null && myBuildsAvailable(storage) && upsertMySet(storage, entry).persisted
    }

    async function saveNewSet(request: BuildSetRequest) {
        if (discardDeclined()) return
        const sent = await sendSetWrite((signal) => createBuildSet(request, signal))
        if (sent === null) return
        if (!sent.ok) {
            setSetMessage(sent.message)
            return
        }
        const { created } = sent
        const persisted = rememberSet({ id: created.id, name: request.name, editSecret: created.editSecret, revision: created.revision, updatedAt: created.updatedAt })
        setMySetSecrets((known) => ({ ...known, [created.id]: created.editSecret }))
        setEntries((list) => withLoadedEntry(list, setEntry({ id: created.id, name: request.name }, true)))
        setUnstoredSetKey(persisted ? null : entryKey.set(created.id))
        setSetForm(null)
        startOpenSet(created.id, { mine: [created.id] })
    }

    async function saveEditedSet(request: BuildSetRequest) {
        if (openSet === null || openSetId === null || setSecret === null) return
        const { key, revision, ids } = openSet
        const changed = !sameMembers(request.members, ids)
        if (changed && discardDeclined()) return
        const activeId = setMembers === null ? null : loadedMember(setMembers, openSet.active)?.id
        const sent = await sendSetWrite((signal) => updateBuildSet(openSetId, request, setSecret, revision, signal))
        if (sent === null) return
        if (sent.ok) {
            const { updated } = sent
            rememberSet({ id: openSetId, name: request.name, editSecret: setSecret, revision: updated.revision, updatedAt: updated.updatedAt })
            setEntries((list) => list.map((entry) => (entry.key === key ? { ...entry, name: request.name } : entry)))
            setOpenSet((current) => (current?.key === key ? { ...current, revision: updated.revision } : current))
            setSetForm(null)
            if (changed) startOpenSet(openSetId, { preferred: activeId ?? undefined })
        } else if (sent.status === 412) {
            setSetForm(null)
            chooseEntry(key, (opened) =>
                rememberSet({ id: openSetId, name: opened.entry.name, editSecret: setSecret, revision: opened.record.revision, updatedAt: opened.record.updatedAt }),
            )
            setSetMessage(sent.message)
        } else if (sent.status === 401 || sent.status === 403) {
            setRefusedSets((refused) => new Set(refused).add(openSetId))
            setEntries((list) => list.map((entry) => (entry.key === key ? { ...entry, shared: true } : entry)))
            setSetForm(null)
            setSetMessage(sent.message)
        } else setSetMessage(sent.message)
    }

    function closeSetForm() {
        if (setSaving) return
        const opener = setForm === 'edit' ? 'edit-set' : 'new-set'
        setSetForm(null)
        setSetMessage(null)
        document.querySelector<HTMLElement>(`[data-testid="${opener}"]`)?.focus()
    }

    const editingCurrent = setForm === 'edit' && openSet !== null && openSetEntry !== undefined
    const sets: SetControls = {
        open: setForm,
        canEdit: setSecret !== null,
        message: setMessage,
        unstored: openSet !== null && openSet.key === unstoredSetKey,
        options: memberOptions(
            entries,
            editingCurrent ? openSet.ids.map((id, i) => ({ id, name: setMembers !== null && 'entry' in setMembers[i] ? setMembers[i].entry.name : null })) : [],
        ),
        prefill: editingCurrent ? { name: openSetEntry.name, picks: openSet.ids } : { name: '', picks: [] },
        onOpen: (kind) => {
            setSetMessage(null)
            setSetForm(kind)
        },
        onSubmit: (request) => void (setForm === 'edit' ? saveEditedSet(request) : saveNewSet(request)),
        onCancel: closeSetForm,
    }

    const alreadyPinned = result !== null && run !== null && pin !== null && pin.text === run.text && pin.durationSeconds === run.durationSeconds

    function pinShownRun() {
        if (result === null || run === null) return
        pinTouched.current = true
        setPin({ result, ...run })
        const storage = browserStorage()
        if (storage) writeStoredPin(storage, { version: 1, name: run.name, text: run.text, durationSeconds: run.durationSeconds })
    }

    function unpin() {
        pinTouched.current = true
        setPin(null)
        const storage = browserStorage()
        if (storage) clearStoredPin(storage)
    }

    return (
        <Layout home={false}>
            <Head>
                <title>{pageTitle}</title>
            </Head>
            <section className={cn(utilStyles.headingMd, 'container', workbenchStyles.pageSection)}>
                <div className={workbenchStyles.headingRow}>
                    <h1>{pageTitle}</h1>
                    <PageHelp />
                </div>
                <BuildInput
                    runBarRef={runBarRef}
                    entries={entries}
                    selected={openSet?.key ?? selected}
                    memberPicker={
                        <SetMemberPicker
                            members={setMembers?.map((member) => ({ position: member.position, name: 'entry' in member ? member.entry.name : null })) ?? null}
                            active={openSet?.active ?? 1}
                            disabled={busy}
                            onSwitch={switchMember}
                        />
                    }
                    edited={edited}
                    onBuildSelect={(key) => chooseEntry(key)}
                    duration={duration}
                    onDurationChange={setDuration}
                    durationError={autoRun.durationError}
                    status={status}
                    settled={settled}
                    conversion={conversion}
                    busy={busy}
                    entry={selectedEntry}
                    editSecret={editSecret}
                    onCreated={recordCreated}
                    onUpdated={recordUpdated}
                    onRenamed={recordRenamed}
                    sets={sets}
                    hasResult={result !== null}
                    onSubmit={() => autoRun.flush()}
                    view={view}
                    onViewChange={setView}
                />
                {loadError !== null ? (
                    <div data-testid="saved-build-error" role="alert" className="alert alert-warning">
                        {loadError}
                    </div>
                ) : null}
                <WorkbenchColumns
                    build={
                        <>
                            <h2 className="h4" id="build-order-heading" data-testid="build-order-heading">
                                Build order
                            </h2>
                            {view === 'text' ? (
                                <BuildTextEditor
                                    text={text}
                                    onChange={editText}
                                    errorLines={issueLines(clientIssues)}
                                    annotations={annotations}
                                    lines={parsed.ok ? parsed.lines : parsed.partial.lines}
                                    activeStep={activeStep}
                                    onActiveStepChange={onActiveStepChange}
                                    disabled={busy}
                                    labelledBy="build-order-heading"
                                />
                            ) : parsed.ok === true ? (
                                <StepTable
                                    order={parsed.order}
                                    catalog={catalog}
                                    onChange={(order) => setText(formatBuildOrderText(order))}
                                    openRows={openRows}
                                    onOpenRowsChange={setOpenRows}
                                    disabled={busy}
                                    annotations={annotations}
                                    activeStep={activeStep}
                                    onActiveStepChange={onActiveStepChange}
                                />
                            ) : (
                                <div data-testid="step-table-unavailable" className="alert alert-secondary">
                                    {parsed.issues[0].message}
                                </div>
                            )}
                            <IssueList issues={rejected ? autoRun.serverIssues : clientIssues} omittedIssues={rejected ? autoRun.omittedIssues : 0} />
                            {autoRun.errorMessage !== null ? (
                                <div data-testid="simulation-error" role="alert" className="alert alert-danger mt-2">
                                    <p className="mb-0">{autoRun.errorMessage}</p>
                                </div>
                            ) : null}
                            {status === 'failed' ? (
                                <button type="button" data-testid="simulation-retry" className="btn btn-outline-danger" onClick={autoRun.retry}>
                                    Try again
                                </button>
                            ) : null}
                        </>
                    }
                    results={
                        <div>
                            <h2 className="h4 border-bottom" data-testid="results-heading">
                                Results
                            </h2>
                            <ComparePanel
                                current={result}
                                pinned={pin?.result ?? null}
                                pinnedName={pin?.name ?? null}
                                alreadyPinned={alreadyPinned}
                                onPin={pinShownRun}
                                onUnpin={unpin}
                                collapsed={chartLayout.layout.collapsed.includes(KEY_RESULTS_PANEL_ID)}
                                onToggleCollapsed={() => chartLayout.toggle(KEY_RESULTS_PANEL_ID)}
                            />
                            {runList.runs.length > 0 ? (
                                <Results
                                    runs={runList.runs}
                                    activePosition={runList.activePosition}
                                    activeStep={activeStep}
                                    dimmed={stale}
                                    describedByStatus={statusDescribesResults(stale, status, true)}
                                    infoExpanded={infoExpanded}
                                    onInfoToggle={() => setInfoExpanded((v) => !v)}
                                    chartLayout={chartLayout}
                                />
                            ) : null}
                        </div>
                    }
                />
            </section>
        </Layout>
    )
}
