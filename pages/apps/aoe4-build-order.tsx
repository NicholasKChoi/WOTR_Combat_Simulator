import utilStyles from '../../styles/utils.module.css'

import { useEffect, useMemo, useRef, useState } from 'react'
import type { GetStaticProps } from 'next'
import Head from 'next/head'
import { useRouter } from 'next/router'
import cn from 'classnames'

import Layout from '../../components/layout'
import { BuildInput, type EditorView, type SetControls } from '../../components/apps/aoe4-build-order/build-input'
import { civSelectState, withCiv } from '../../components/apps/aoe4-build-order/civ-select'
import { BuildTextEditor } from '../../components/apps/aoe4-build-order/build-text-editor'
import { PageHelp } from '../../components/apps/aoe4-build-order/page-help'
import { IssueList } from '../../components/apps/aoe4-build-order/issue-list'
import { statusDescribesResults } from '../../components/apps/aoe4-build-order/auto-run-status'
import { buildAnnotations } from '../../components/apps/aoe4-build-order/step-annotations'
import { issueLines } from '../../components/apps/aoe4-build-order/text-lines'
import { type LiveInput, catalogForText, resultsStale, sameInput } from '../../components/apps/aoe4-build-order/auto-run'
import { browserStorage } from '../../components/apps/aoe4-build-order/browser-storage'
import {
    entryKey,
    entryLabel,
    isEdited,
    linkEntry,
    mineEntries,
    mySetEntries,
    namedEntry,
    openedSetEntries,
    runName,
    savedMineEntry,
    setEntry,
    shouldRememberOpenedSet,
    templateEntries,
    withCreatedEntry,
    withLoadedEntry,
    withMyBuilds,
    withMySets,
    withOpenedSets,
    withRenamedEntry,
    type LibraryEntry,
} from '../../components/apps/aoe4-build-order/build-library'
import { type InitialBuildQuery, initialBuildQuery, nextBuildQuery } from '../../components/apps/aoe4-build-order/build-query'
import { MY_BUILDS_STORAGE_KEY, myBuildsAvailable, readMyBuilds } from '../../components/apps/aoe4-build-order/my-builds-storage'
import { MY_SETS_STORAGE_KEY, type MySetEntry, readMySets, upsertMySet } from '../../components/apps/aoe4-build-order/my-sets-storage'
import {
    OPENED_SETS_STORAGE_KEY,
    readOpenedSets,
    removeOpenedSet,
    upsertOpenedSet,
} from '../../components/apps/aoe4-build-order/opened-sets-storage'
import { createNamedBuild, loadNamedBuild } from '../../components/apps/aoe4-build-order/named-build-client'
import { remember as rememberMyBuild } from '../../components/apps/aoe4-build-order/save-build'
import { settleSearchMarks, shownSearchMarks } from '../../components/apps/aoe4-build-order/search-mark-state'
import type { PageSearchMarks } from '../../components/apps/aoe4-build-order/search-mark-state'
import { SearchPanel } from '../../components/apps/aoe4-build-order/search-panel'
import type { SearchLineMark } from '../../lib/aoe4-build-order/search/search-marks'
import { NOT_ADDED_MESSAGE, NOT_SAVED_MESSAGE, addToSetFailureMessage, addToSetPlan, bestBuildName, bestBuildOrder, bestRoundTrips } from '../../components/apps/aoe4-build-order/search-add-to-set'
import { createBuildSet, loadBuildSet, updateBuildSet } from '../../components/apps/aoe4-build-order/build-set-client'
import {
    chartRunList,
    compareRunList,
    currentMember,
    loadedMember,
    openBuildSet,
    setRunMembers,
    type OpenMember,
    type OpenedSet,
    type SetOpenDeps,
} from '../../components/apps/aoe4-build-order/set-open'
import { memberOptions, sameMembers, type SetFormKind } from '../../components/apps/aoe4-build-order/set-form'
import type { BrowseOpenOutcome } from '../../components/apps/aoe4-build-order/set-browser-model'
import { SetMemberPicker } from '../../components/apps/aoe4-build-order/set-member-picker'
import { useSetRuns } from '../../components/apps/aoe4-build-order/use-set-runs'
import { DataPatchLine, OlderPatchNotice } from '../../components/apps/aoe4-build-order/data-patch'
import { openedSaves } from '../../components/apps/aoe4-build-order/patch-notice'
import { ComparePanel } from '../../components/apps/aoe4-build-order/compare-panel'
import { KEY_RESULTS_PANEL_ID } from '../../components/apps/aoe4-build-order/chart-layout'
import type { RunPosition } from '../../components/apps/aoe4-build-order/chart-rows'
import { Results } from '../../components/apps/aoe4-build-order/results'
import { StepTable } from '../../components/apps/aoe4-build-order/step-table'
import { mergeExternalEdit } from '../../components/apps/aoe4-build-order/step-table-model'
import { loadSavedBuild } from '../../components/apps/aoe4-build-order/saved-build-loader'
import { useAutoRun } from '../../components/apps/aoe4-build-order/use-auto-run'
import { useRunBarHeight } from '../../components/apps/aoe4-build-order/use-run-bar-height'
import workbenchStyles from '../../components/apps/aoe4-build-order/workbench.module.css'
import { useDiscardGuard } from '../../components/apps/aoe4-build-order/use-discard-guard'
import { useChartLayout } from '../../components/apps/aoe4-build-order/use-chart-layout'
import { WorkbenchColumns } from '../../components/apps/aoe4-build-order/workbench-columns'
import type { BuildSetRequest } from '../../lib/aoe4-build-order/build-sets'
import { listBuilds } from '../../lib/aoe4-build-order/builds'
import { CIV_IDS, type CivId } from '../../lib/aoe4-build-order/model'
import { formatBuildOrderText, parseBuildOrderText } from '../../lib/aoe4-build-order/parse-text'
import type { BuildOrderCatalog } from '../../lib/aoe4-build-order/schema'
import { civCatalog } from '../../lib/aoe4-build-order/civ-catalog'
import type { SimulateResponse } from '../../lib/aoe4-build-order/api'
import type { CreateNamedBuildResponse, UpdateNamedBuildResponse } from '../../lib/aoe4-build-order/named-builds'

const pageTitle = 'AoE4 Build Order Simulator'
const DEFAULT_DURATION_SECONDS = 1200

interface PageProps {
    builds: { name: string; text: string }[]
    catalogs: Record<CivId, BuildOrderCatalog>
}

export const getStaticProps: GetStaticProps<PageProps> = async () => ({
    props: {
        builds: listBuilds().map((order) => ({ name: order.name, text: formatBuildOrderText(order) })),
        catalogs: Object.fromEntries(CIV_IDS.map((civ) => [civ, civCatalog(civ)])) as Record<CivId, BuildOrderCatalog>,
    },
})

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
    // The patch the set record was saved on; absent for a set saved before patches were recorded.
    dataPatch?: string
}

const NO_SETS: ReadonlySet<string> = new Set()

interface SetOpenOptions {
    preferred?: string
    mine?: readonly string[]
    onOpened?: (opened: OpenedSet) => void
    onSettled?: (outcome: 'opened' | 'not-found' | 'failed') => void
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

const idSet = (stored: readonly { id: string }[]): ReadonlySet<string> => new Set(stored.map((entry) => entry.id))

function confirmDiscard(label: string): boolean {
    return window.confirm(`Discard your edits to "${label}"?`)
}

export default function AoE4BuildOrder({ builds, catalogs }: PageProps) {
    const router = useRouter()
    const [entries, setEntries] = useState(() => templateEntries(builds))
    const [text, setText] = useState(builds[0]?.text ?? '')
    const [duration, setDuration] = useState(String(DEFAULT_DURATION_SECONDS))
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
    const [openedIds, setOpenedIds] = useState<ReadonlySet<string>>(NO_SETS)
    const [forgottenKey, setForgottenKey] = useState<string | null>(null)
    const [refusedSets, setRefusedSets] = useState<ReadonlySet<string>>(NO_SETS)
    const [setForm, setSetForm] = useState<SetFormKind | null>(null)
    const [setSaving, setSetSaving] = useState(false)
    const [setMessage, setSetMessage] = useState<string | null>(null)
    const [unstoredSetKey, setUnstoredSetKey] = useState<string | null>(null)
    const [setPrefill, setSetPrefill] = useState<{ name: string; picks: readonly string[] } | null>(null)
    const [setFormGeneration, setSetFormGeneration] = useState(0)
    const [searchOpened, setSearchOpened] = useState(false)
    const [searchRunning, setSearchRunning] = useState(false)
    const [adding, setAdding] = useState(false)
    const [searchMarks, setSearchMarks] = useState<PageSearchMarks | null>(null)
    const marksShown = useRef(false)
    const [addMessage, setAddMessage] = useState<string | null>(null)
    const setSaveAbort = useRef<AbortController | null>(null)
    const openSetRef = useRef(openSet)
    const runBarRef = useRef<HTMLFormElement>(null)
    useRunBarHeight(runBarRef)
    const chooseAbort = useRef<AbortController | null>(null)
    const initialLoadInFlight = initialQuery !== null && initialQuery.kind !== 'none' && !loadEnded
    const busy = initialLoadInFlight || choosing || setSaving || adding
    const activeCatalog = catalogForText(catalogs, text)
    const civState = civSelectState({ text, busy, setOpen: openSet !== null })
    const autoRun = useAutoRun({ text, duration, selected, catalogs, hold: initialQuery === null || initialLoadInFlight })
    const { status, conversion, result, shown, settled } = autoRun
    const settledRef = useRef(settled)
    const selectedRef = useRef(selected)
    const runLabel = shown === null ? '' : runName(entries, shown.text, shown.selected)
    const setMembers = useMemo(() => openSet?.members.map((member) => currentMember(member, entries)) ?? null, [openSet, entries])
    const runMembers = useMemo(() => (openSet === null || setMembers === null ? [] : setRunMembers(setMembers, openSet.active)), [openSet, setMembers])
    const setRuns = useSetRuns(runMembers, catalogs)
    const shownRun = useMemo(() => (result === null || shown === null ? null : { selected: shown.selected, name: runLabel, result }), [result, shown, runLabel])
    const runList = useMemo(() => chartRunList(setMembers, shownRun, setRuns), [setMembers, shownRun, setRuns])
    const compareRuns = useMemo(
        () => compareRunList(setMembers, openSet?.active ?? 1, shownRun, status, setRuns),
        [setMembers, openSet, shownRun, status, setRuns],
    )
    const selectedEntry = entries.find((entry) => entry.key === selected)
    const edited = isEdited(selectedEntry, { text, duration })
    const openSetEntry = openSet === null ? undefined : entries.find((entry) => entry.key === openSet.key)
    const openSetId = openSetEntry?.id ?? null
    const openedPatches = useMemo(
        () =>
            openedSaves(
                selectedEntry,
                openSet === null || setMembers === null ? null : { name: openSetEntry?.name ?? '', dataPatch: openSet.dataPatch, members: setMembers },
            ),
        [selectedEntry, openSet, setMembers, openSetEntry?.name],
    )
    const setSecret = openSetId === null || refusedSets.has(openSetId) ? null : (mySetSecrets[openSetId] ?? null)
    const editSecret = selectedEntry?.kind === 'mine' && selectedEntry.id !== null ? (secrets[selectedEntry.id] ?? null) : null
    useDiscardGuard(edited)
    const chartLayout = useChartLayout()
    const parsed = useMemo(() => parseBuildOrderText(text), [text])
    const liveSteps = parsed.ok ? parsed.order.steps : parsed.partial.order.steps
    const stale = useMemo(() => resultsStale({ status, result, shown }, { text, duration, selected }), [status, result, shown, text, duration, selected])
    const annotations = useMemo(
        () => buildAnnotations({ result, shown, live: { text, duration, selected }, liveSteps, landmarks: activeCatalog.landmarks, ageUpTechs: activeCatalog.ageUpTechs, stale }),
        [result, shown, text, duration, selected, liveSteps, activeCatalog.landmarks, activeCatalog.ageUpTechs, stale],
    )
    const onActiveStepChange = (step: number | null) => setActive(step === null || result === null ? null : { result, step })
    const activeStep =
        active !== null && active.result === result && annotations?.steps.some((s) => s.run?.runStep === active.step) ? active.step : null
    const clientIssues = conversion.ok ? [] : conversion.issues
    const rejected = status === 'rejected'

    useEffect(() => {
        const storage = browserStorage()
        if (storage === null || !myBuildsAvailable(storage)) return
        const stored = readMyBuilds(storage)
        const storedSets = readMySets(storage)
        const opened = readOpenedSets(storage)
        const sets = mySetEntries(storedSets)
        setEntries((list) => withOpenedSets(withMySets(withMyBuilds(list, mineEntries(stored)), sets, null), openedSetEntries(opened, storedSets), null, storedSets))
        setSecrets(secretsOf(stored))
        setMySetSecrets(secretsOf(storedSets))
        setOpenedIds(idSet(opened))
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
        function reread(event: StorageEvent) {
            if (event.key !== null && event.key !== OPENED_SETS_STORAGE_KEY) return
            const storage = browserStorage()
            if (storage === null || !myBuildsAvailable(storage)) return
            const opened = readOpenedSets(storage)
            const storedSets = readMySets(storage)
            setEntries((list) => withOpenedSets(list, openedSetEntries(opened, storedSets), openSetKey, storedSets))
            setOpenedIds(idSet(opened))
        }
        window.addEventListener('storage', reread)
        return () => window.removeEventListener('storage', reread)
    }, [openSetKey])

    useEffect(() => {
        if (forgottenKey === null || forgottenKey === openSetKey) return
        setEntries((list) => list.filter((entry) => entry.key !== forgottenKey || entry.shared !== true))
        setForgottenKey(null)
    }, [forgottenKey, openSetKey])

    useEffect(() => {
        setSetForm(null)
    }, [selected, openSetKey])

    useEffect(() => {
        if (setForm === null) setSetPrefill(null)
    }, [setForm])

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
                if ('set' in loaded) {
                    rememberOpenedSet(loaded.set)
                    showSet(loaded.set)
                } else showEntry(loaded.entry)
            } else {
                if (query.kind === 'set' && loaded.status === 'not-found') dropMissingSet(query.id)
                setLoadError((query.kind === 'set' ? SET_LOAD_ERRORS : LOAD_ERRORS)[loaded.status])
            }
            setLoadEnded(true)
        })
        return () => controller.abort()
    }, [router.isReady])

    useEffect(() => {
        const settled = settleSearchMarks(searchMarks, marksShown.current, selected, text)
        marksShown.current = settled.armed
        if (settled.marks !== searchMarks) setSearchMarks(settled.marks)
    }, [searchMarks, selected, text])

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
        setOpenSet({ key: opened.entry.key, members: opened.members, ids: opened.record.members, revision: opened.record.revision, active: opened.active, dataPatch: opened.record.dataPatch })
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

    function rememberOpenedSet(opened: OpenedSet) {
        const storage = browserStorage()
        if (storage === null || !shouldRememberOpenedSet(opened.entry, readMySets(storage))) return
        const { sets, persisted } = upsertOpenedSet(storage, { id: opened.record.id, name: opened.record.name, openedAt: new Date().toISOString() })
        if (persisted) setOpenedIds(idSet(sets))
    }

    function dropMissingSet(id: string) {
        const storage = browserStorage()
        if (storage !== null && readMySets(storage).some((set) => set.id === id)) return
        if (storage !== null) setOpenedIds(idSet(removeOpenedSet(storage, id).sets))
        setEntries((list) => list.filter((entry) => entry.key !== entryKey.set(id) || entry.shared !== true))
    }

    function forgetOpenSet() {
        const storage = browserStorage()
        if (openSet === null || openSetId === null || storage === null) return
        setOpenedIds(idSet(removeOpenedSet(storage, openSetId).sets))
        setForgottenKey(openSet.key)
        document.getElementById('build-order-select')?.focus()
    }

    function startOpenSet(id: string, { preferred, mine = [], onOpened, onSettled }: SetOpenOptions = {}) {
        startChoose(
            (signal) => openBuildSet(id, setOpenDeps([...Object.keys(mySetSecrets), ...mine], refusedSets), signal, preferred),
            (opened) => {
                if (opened.status === 'ok') {
                    rememberOpenedSet(opened.set)
                    onOpened?.(opened.set)
                    autoRun.flush(showSet(opened.set))
                    onSettled?.('opened')
                } else if (opened.status !== 'aborted') {
                    if (opened.status === 'not-found') dropMissingSet(id)
                    setLoadError(SET_CHOOSE_ERRORS[opened.status])
                    onSettled?.(opened.status)
                }
            },
        )
    }

    function clearForChoose() {
        setLoadError(null)
        setSetMessage(null)
        setSaveAbort.current?.abort()
        setSaveAbort.current = null
        setSetSaving(false)
        chooseAbort.current?.abort()
        chooseAbort.current = null
        setChoosing(false)
    }

    function openFromBrowser(id: string): Promise<BrowseOpenOutcome> {
        if (discardDeclined()) return Promise.resolve('declined')
        clearForChoose()
        return new Promise((resolve) => {
            startOpenSet(id, { onSettled: resolve })
            // An open the page aborts later (another choose) never settles, so the dialog is told.
            chooseAbort.current?.signal.addEventListener('abort', () => resolve('aborted'))
        })
    }

    function chooseEntry(key: string, onSetOpened?: (opened: OpenedSet) => void) {
        const entry = entries.find((candidate) => candidate.key === key)
        if (entry === undefined) return
        if (selectedEntry !== undefined && edited && !confirmDiscard(entryLabel(selectedEntry, false))) {
            document.getElementById('build-order-select')?.focus()
            return
        }
        clearForChoose()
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
        const entry = savedMineEntry(response.id, name, input, 1, catalogForText(catalogs, input.text).dataPatch)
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
        const loaded = { text: input.text, duration: input.duration, revision: response.revision, dataPatch: catalogForText(catalogs, input.text).dataPatch }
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
        if (storage === null || !myBuildsAvailable(storage)) return false
        const { persisted } = upsertMySet(storage, entry)
        setOpenedIds(idSet(removeOpenedSet(storage, entry.id).sets))
        return persisted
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
            setOpenSet((current) => (current?.key === key ? { ...current, revision: updated.revision, dataPatch: activeCatalog.dataPatch } : current))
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

    function placeSearchMarks(next: PageSearchMarks) {
        marksShown.current = false
        setSearchMarks(next)
    }

    function applySearch(nextText: string, durationSeconds: number, marks: (SearchLineMark | null)[]) {
        if (busy) return
        const nextDuration = String(durationSeconds)
        placeSearchMarks({ key: selected, text: nextText, lines: marks })
        editText(nextText)
        setDuration(nextDuration)
        setView('text')
        autoRun.flush({ text: nextText, duration: nextDuration, selected })
    }

    async function addSearchBest(bestText: string, durationSeconds: number, formName: string, marks: (SearchLineMark | null)[]) {
        if (busy) return
        const savedId = selectedEntry?.kind === 'mine' || selectedEntry?.kind === 'shared' ? selectedEntry.id : null
        const target = openSet !== null && openSetId !== null && setSecret !== null ? { key: openSet.key, id: openSetId, name: openSetEntry?.name ?? '', secret: setSecret, revision: openSet.revision } : null
        const plan = (newId: string) => addToSetPlan({ openSet: openSet === null ? null : { ids: openSet.ids, owned: setSecret !== null }, selectedId: savedId, newId })
        if (plan('').kind === 'append' && discardDeclined()) return
        setAddMessage(null)
        const converted = bestBuildOrder(bestText, catalogs)
        if (!converted.ok) {
            setAddMessage(NOT_SAVED_MESSAGE)
            return
        }
        const name = bestBuildName(formName, selectedEntry === undefined ? 'Custom build' : entryLabel(selectedEntry, false))
        setAdding(true)
        try {
            const sent = await createNamedBuild({ buildOrder: { ...converted.order, name }, durationSeconds })
            if (!sent.ok) {
                setAddMessage(addToSetFailureMessage(sent))
                return
            }
            const { response } = sent
            rememberMyBuild({ id: response.id, name, editSecret: response.editSecret, revision: 1, updatedAt: response.updatedAt })
            setSecrets((known) => ({ ...known, [response.id]: response.editSecret }))
            const entry = savedMineEntry(response.id, name, { text: bestText, duration: String(durationSeconds) }, 1, catalogForText(catalogs, bestText).dataPatch)
            setEntries((list) => withCreatedEntry(list, entry, selectedRef.current))
            if (bestRoundTrips(bestText, converted.order)) placeSearchMarks({ key: entryKey.named(response.id), text: bestText, lines: marks })
            const next = plan(response.id)
            if (next.kind === 'new-set') {
                setSetPrefill({ name: '', picks: next.picks })
                setSetFormGeneration((generation) => generation + 1)
                setSetMessage(null)
                setSetForm('new')
                return
            }
            if (target !== null) await appendToSet(target, next.members, response.id)
        } finally {
            setAdding(false)
        }
    }

    async function appendToSet(target: { key: string; id: string; name: string; secret: string; revision: number }, members: string[], newId: string) {
        const sent = await sendSetWrite((signal) => updateBuildSet(target.id, { name: target.name, members }, target.secret, target.revision, signal))
        if (sent === null) return
        if (!sent.ok) {
            setAddMessage(NOT_ADDED_MESSAGE)
            return
        }
        const { updated } = sent
        rememberSet({ id: target.id, name: target.name, editSecret: target.secret, revision: updated.revision, updatedAt: updated.updatedAt })
        setOpenSet((current) => (current?.key === target.key ? { ...current, revision: updated.revision, dataPatch: activeCatalog.dataPatch } : current))
        setSetForm(null)
        startOpenSet(target.id, { preferred: newId })
    }

    const editingCurrent = setForm === 'edit' && openSet !== null && openSetEntry !== undefined
    const sets: SetControls = {
        open: setForm,
        generation: setFormGeneration,
        canEdit: setSecret !== null,
        canForget: openSetId !== null && openSetEntry?.shared === true && openedIds.has(openSetId),
        onForget: forgetOpenSet,
        message: setMessage,
        unstored: openSet !== null && openSet.key === unstoredSetKey,
        options: memberOptions(
            entries,
            editingCurrent ? openSet.ids.map((id, i) => ({ id, name: setMembers !== null && 'entry' in setMembers[i] ? setMembers[i].entry.name : null })) : [],
        ),
        prefill: editingCurrent ? { name: openSetEntry.name, picks: openSet.ids } : setForm === 'new' && setPrefill !== null ? setPrefill : { name: '', picks: [] },
        onOpen: (kind) => {
            setSetPrefill(null)
            setSetMessage(null)
            setSetForm(kind)
        },
        onSubmit: (request) => void (setForm === 'edit' ? saveEditedSet(request) : saveNewSet(request)),
        onCancel: closeSetForm,
        mySetIds: new Set(Object.keys(mySetSecrets)),
        onBrowseOpen: openFromBrowser,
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
                    civ={civState.civ}
                    civDisabled={civState.disabled}
                    onCivChange={(civ) => editText(withCiv(text, civ))}
                    entry={selectedEntry}
                    editSecret={editSecret}
                    onCreated={recordCreated}
                    onUpdated={recordUpdated}
                    onRenamed={recordRenamed}
                    sets={sets}
                    hasResult={result !== null}
                    onSubmit={() => autoRun.flush()}
                    view={view}
                    onViewChange={(next) => {
                        if (next === 'search') setSearchOpened(true)
                        setView(next)
                    }}
                    searchRunning={searchRunning}
                />
                {loadError !== null ? (
                    <div data-testid="saved-build-error" role="alert" className="alert alert-warning">
                        {loadError}
                    </div>
                ) : null}
                <OlderPatchNotice current={activeCatalog.dataPatch} saves={openedPatches} />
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
                                    searchMarks={shownSearchMarks(searchMarks, selected, text)}
                                    lines={parsed.ok ? parsed.lines : parsed.partial.lines}
                                    activeStep={activeStep}
                                    onActiveStepChange={onActiveStepChange}
                                    disabled={busy}
                                    labelledBy="build-order-heading"
                                />
                            ) : view === 'search' ? null : parsed.ok === true ? (
                                <StepTable
                                    order={parsed.order}
                                    catalog={activeCatalog}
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
                            {searchOpened ? (
                                <div data-testid="search-view" hidden={view !== 'search'}>
                                    <SearchPanel
                                        text={text}
                                        durationSeconds={autoRun.durationError === null ? Number(duration) : null}
                                        createWorker={() => new Worker(new URL('../../components/apps/aoe4-build-order/search.worker.ts', import.meta.url))}
                                        onApply={applySearch}
                                        onAddToSet={(bestText, durationSeconds, name, marks) => void addSearchBest(bestText, durationSeconds, name, marks)}
                                        addToSet={{ adding, message: addMessage }}
                                        onRunningChange={setSearchRunning}
                                    />
                                </div>
                            ) : null}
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
                            <DataPatchLine dataPatch={activeCatalog.dataPatch} />
                            <ComparePanel
                                runs={compareRuns}
                                activePosition={openSet?.active ?? null}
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
