import type { SimulateResponse } from '../../../lib/aoe4-build-order/api'
import type { BuildSet } from '../../../lib/aoe4-build-order/build-sets'
import type { NamedBuild } from '../../../lib/aoe4-build-order/named-builds'
import { namedEntry, setEntry, type LibraryEntry, type LoadedVersion } from './build-library'
import type { ChartRun, RunPosition } from './chart-rows'
import type { AutoRunStatus } from './auto-run'
import { keyNumbers, type CompareRun } from './compare'
import type { SetMember, SetRuns } from './use-set-runs'

export interface SetOpenDeps {
    loadSet(id: string, signal: AbortSignal): Promise<{ ok: true; set: BuildSet } | { ok: false; status: number | 'network' }>
    loadMember(id: string, signal: AbortSignal): Promise<{ status: 'ok'; build: NamedBuild } | { status: 'not-found' } | { status: 'failed' }>
    myBuildIds: ReadonlySet<string>
    mySetIds: ReadonlySet<string>
}

export type OpenMember = { position: RunPosition; entry: LibraryEntry & { loaded: LoadedVersion } } | { position: RunPosition; unavailable: true }

export interface OpenedSet {
    entry: LibraryEntry
    members: OpenMember[]
    record: BuildSet
    active: RunPosition
}

export type SetOpenResult = { status: 'ok'; set: OpenedSet } | { status: 'not-found' } | { status: 'failed' } | { status: 'aborted' }

const ABORTED: SetOpenResult = { status: 'aborted' }

export function memberEntry(build: NamedBuild, myBuildIds: ReadonlySet<string>): LibraryEntry & { loaded: LoadedVersion } {
    const entry = namedEntry(myBuildIds.has(build.id) ? 'mine' : 'shared', build)
    return { ...entry, loaded: entry.loaded! }
}

export async function openBuildSet(id: string, deps: SetOpenDeps, signal: AbortSignal, preferredActiveId?: string): Promise<SetOpenResult> {
    if (signal.aborted) return ABORTED
    const loaded = await deps.loadSet(id, signal)
    if (signal.aborted) return ABORTED
    if (!loaded.ok) return { status: loaded.status === 404 ? 'not-found' : 'failed' }
    const replies = await Promise.all(loaded.set.members.map((member) => deps.loadMember(member, signal)))
    if (signal.aborted) return ABORTED
    const members = replies.map((reply, i): OpenMember => {
        const position = (i + 1) as RunPosition
        return reply.status === 'ok' ? { position, entry: memberEntry(reply.build, deps.myBuildIds) } : { position, unavailable: true }
    })
    const first = members.find((member) => 'entry' in member)
    if (first === undefined) return { status: 'failed' }
    const preferred = members.find((member) => 'entry' in member && member.entry.id === preferredActiveId)
    const { set } = loaded
    return {
        status: 'ok',
        set: { entry: setEntry(set, deps.mySetIds.has(set.id)), members, record: set, active: (preferred ?? first).position },
    }
}

export function loadedMember(members: readonly OpenMember[], position: RunPosition): (LibraryEntry & { loaded: LoadedVersion }) | null {
    const member = members.find((candidate) => candidate.position === position)
    return member !== undefined && 'entry' in member ? member.entry : null
}

// A member's current version: the listed entry once it holds a loaded version (a save updates it), else the one the open loaded.
export function currentMember(member: OpenMember, entries: readonly LibraryEntry[]): OpenMember {
    if (!('entry' in member)) return member
    const listed = entries.find((entry) => entry.key === member.entry.key)
    return listed?.loaded ? { position: member.position, entry: { ...listed, loaded: listed.loaded } } : member
}

export function setRunMembers(members: readonly OpenMember[], active: RunPosition): SetMember[] {
    return members
        .filter((member) => member.position !== active)
        .map((member) => {
            if (!('entry' in member)) return { position: member.position, unavailable: true }
            const { name, loaded } = member.entry
            return { position: member.position, name, text: loaded.text, durationSeconds: Number(loaded.duration) }
        })
}

export interface ShownRun {
    selected: string
    name: string
    result: SimulateResponse
}

export interface RunList {
    runs: ChartRun[]
    activePosition: RunPosition
}

const NO_RUNS: RunList = { runs: [], activePosition: 1 }

// The shown result is drawn only at the position of the member it belongs to, never under another member's name.
export function chartRunList(members: readonly OpenMember[] | null, shown: ShownRun | null, setRuns: SetRuns): RunList {
    if (shown === null) return NO_RUNS
    if (members === null) return { runs: [{ position: 1, name: shown.name, result: shown.result }], activePosition: 1 }
    const owner = members.find((member) => 'entry' in member && member.entry.key === shown.selected)
    if (owner === undefined) return NO_RUNS
    const runs: ChartRun[] = []
    for (const member of members) {
        if (member === owner) {
            runs.push({ position: member.position, name: shown.name, result: shown.result })
            continue
        }
        const run = setRuns[member.position]
        if ('entry' in member && run?.status === 'ok' && run.result !== null) runs.push({ position: member.position, name: member.entry.name, result: run.result })
    }
    return { runs, activePosition: owner.position }
}

const FAILED_STATUSES: readonly AutoRunStatus[] = ['invalid', 'rejected', 'failed']

function okCompareRun(position: RunPosition, name: string, result: SimulateResponse): CompareRun {
    return { position, name, numbers: keyNumbers(result), status: 'ok', durationSeconds: result.durationSeconds }
}

function pendingCompareRun(position: RunPosition, name: string, status: CompareRun['status']): CompareRun {
    return { position, name, numbers: null, status, durationSeconds: null }
}

// The active member shows the auto-run's last good result only when it was produced for that member's entry.
export function compareRunList(members: readonly OpenMember[] | null, active: RunPosition, shown: ShownRun | null, autoRunStatus: AutoRunStatus, setRuns: SetRuns): CompareRun[] {
    if (members === null) return shown === null ? [] : [okCompareRun(1, shown.name, shown.result)]
    return members.map((member): CompareRun => {
        const { position } = member
        if (!('entry' in member)) return pendingCompareRun(position, 'unavailable', 'unavailable')
        const { name } = member.entry
        if (position === active) {
            if (shown !== null && shown.selected === member.entry.key) return okCompareRun(position, shown.name, shown.result)
            return pendingCompareRun(position, name, FAILED_STATUSES.includes(autoRunStatus) ? 'failed' : 'running')
        }
        const run = setRuns[position]
        if (run?.status === 'ok' && run.result !== null) return okCompareRun(position, name, run.result)
        return pendingCompareRun(position, name, run === undefined || run.status === 'ok' ? 'running' : run.status)
    })
}
