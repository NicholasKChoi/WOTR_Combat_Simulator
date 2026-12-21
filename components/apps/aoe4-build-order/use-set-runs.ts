import { useEffect, useRef, useState } from 'react'

import type { SimulateRequest, SimulateResponse } from '../../../lib/aoe4-build-order/api'
import type { CivId } from '../../../lib/aoe4-build-order/model'
import type { BuildOrderCatalog } from '../../../lib/aoe4-build-order/schema'
import { readOutcome, settledFields, type AutoRunDeps, type Outcome } from './auto-run'
import { postSimulation } from './simulate-client'

export type SetRunPosition = 1 | 2 | 3

export interface AvailableSetMember {
    position: SetRunPosition
    name: string
    text: string
    durationSeconds: number
}

export interface UnavailableSetMember {
    position: SetRunPosition
    unavailable: true
}

export type SetMember = AvailableSetMember | UnavailableSetMember

export type SetRunStatus = 'ok' | 'running' | 'unavailable' | 'failed'

export interface SetRunEntry {
    status: SetRunStatus
    result: SimulateResponse | null
}

export type SetRuns = Partial<Record<SetRunPosition, SetRunEntry>>

export interface SetRunsController {
    setMembers(members: readonly SetMember[]): void
    dispose(): void
    getRuns(): SetRuns
}

const RUNNING: SetRunEntry = { status: 'running', result: null }
const UNAVAILABLE: SetRunEntry = { status: 'unavailable', result: null }
const FAILED: SetRunEntry = { status: 'failed', result: null }

const NO_RUNS: SetRuns = {}

function runKey(member: AvailableSetMember): string {
    return JSON.stringify([member.text, member.durationSeconds])
}

function sameRuns(a: SetRuns, b: SetRuns): boolean {
    const positions = Object.keys(a)
    if (positions.length !== Object.keys(b).length) return false
    return positions.every((position) => {
        const before = a[Number(position) as SetRunPosition]
        const after = b[Number(position) as SetRunPosition]
        return after !== undefined && before?.status === after.status && Object.is(before.result, after.result)
    })
}

// A 400 is a verdict on the build itself and is cached; any other failure may pass, so it is retried.
function answerOf(outcome: Outcome): { entry: SetRunEntry; cached: boolean } {
    if (outcome.kind === 'result') return { entry: { status: 'ok', result: outcome.result }, cached: true }
    return { entry: FAILED, cached: outcome.kind === 'rejected' || outcome.status === 400 }
}

export function createSetRunsController(deps: AutoRunDeps, onChange: (runs: SetRuns) => void): SetRunsController {
    const answers = new Map<string, SetRunEntry>()
    const inflight = new Map<string, AbortController>()
    let assigned: { position: SetRunPosition; key: string | null }[] = []
    let runs: SetRuns = NO_RUNS
    let disposed = false

    function commit(next: SetRuns): void {
        if (sameRuns(runs, next)) return
        runs = next
        onChange(next)
    }

    // Staleness is by identity of the in-flight entry, not by AbortError: a post that ignores its signal still resolves.
    async function send(request: SimulateRequest, key: string, abort: AbortController): Promise<void> {
        const isLatest = () => inflight.get(key) === abort
        let outcome: Outcome
        try {
            const response = await deps.post(request, abort.signal)
            if (!isLatest()) return
            outcome = await readOutcome(response)
        } catch {
            outcome = { kind: 'failed', status: null }
        }
        if (!isLatest()) return
        inflight.delete(key)
        const { entry, cached } = answerOf(outcome)
        if (cached) answers.set(key, entry)
        const next = { ...runs }
        for (const member of assigned) if (member.key === key) next[member.position] = entry
        commit(next)
    }

    function entryFor(member: AvailableSetMember, key: string): SetRunEntry {
        const answer = answers.get(key)
        if (answer !== undefined) return answer
        if (inflight.has(key)) return RUNNING
        const { request } = settledFields({ text: member.text, duration: String(member.durationSeconds), selected: '' }, deps.catalogs)
        if (request === null) {
            answers.set(key, FAILED)
            return FAILED
        }
        const abort = new AbortController()
        inflight.set(key, abort)
        void send(request, key, abort)
        return RUNNING
    }

    return {
        setMembers(members) {
            if (disposed) return
            const next: SetRuns = {}
            const needed = new Set<string>()
            assigned = members.map((member) => {
                if ('unavailable' in member) {
                    next[member.position] = UNAVAILABLE
                    return { position: member.position, key: null }
                }
                const key = runKey(member)
                needed.add(key)
                next[member.position] = entryFor(member, key)
                return { position: member.position, key }
            })
            for (const [key, abort] of inflight) {
                if (needed.has(key)) continue
                abort.abort()
                inflight.delete(key)
            }
            commit(next)
        },
        dispose() {
            if (disposed) return
            disposed = true
            for (const abort of inflight.values()) abort.abort()
            inflight.clear()
        },
        getRuns: () => runs,
    }
}

// The controller is created in an effect, never during render, so the prerendered HTML and the first
// client render come from the empty initial state and nothing is posted before hydration.
export function useSetRuns(members: readonly SetMember[], catalogs: Record<CivId, BuildOrderCatalog>): SetRuns {
    const controller = useRef<SetRunsController | null>(null)
    const latest = useRef(members)
    latest.current = members
    const [runs, setRuns] = useState<SetRuns>(NO_RUNS)
    // Keyed by content so a caller that rebuilds the array each render does not repost a failed request.
    const signature = JSON.stringify(members)

    useEffect(() => {
        const created = createSetRunsController({ catalogs, post: (request, signal) => postSimulation(request.buildOrder, request.inputs?.durationSeconds ?? 0, signal) }, setRuns)
        controller.current = created
        return () => {
            created.dispose()
            controller.current = null
        }
    }, [])

    useEffect(() => {
        controller.current?.setMembers(latest.current)
    }, [signature])

    return runs
}
