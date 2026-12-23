import { parseTemplateSeconds, readSearchDirectives } from '../../../lib/aoe4-build-order/search/template'
import type { TemplateIssue } from '../../../lib/aoe4-build-order/search/template'
import { composeSearchTemplate, copySearchForm } from '../../../lib/aoe4-build-order/search/template-form'
import type { SearchForm } from '../../../lib/aoe4-build-order/search/template-form'
import type { SearchProgress, SearchWorkerMessage, SearchWorkerRequest } from '../../../lib/aoe4-build-order/search/worker-protocol'

export { BEST_ROWS } from '../../../lib/aoe4-build-order/search/worker-protocol'

export interface SearchRunTemplate {
    durationSeconds: number
    name: string
    form: SearchForm
    body: string
    formLines: number
}

export type SearchRunState =
    | { status: 'idle' }
    | { status: 'issues'; issues: TemplateIssue[]; formLines: number; form: SearchForm }
    | { status: 'running' | 'done' | 'stopped'; progress: SearchProgress; stoppedBy?: 'budget' | 'exhausted' | 'stopped'; template: SearchRunTemplate }
    | { status: 'failed'; message: string; progress: SearchProgress | null; template: SearchRunTemplate | null }

export interface SearchRunController {
    start(form: SearchForm, body: string): void
    stop(): void
    dispose(): void
    getState(): SearchRunState
}

export const initialSearchRunState: SearchRunState = { status: 'idle' }

export const DIRECTIVE_IN_BODY_MESSAGE = 'Move this line into the search form (use "Move #search lines to the form").'
export const COULD_NOT_START_MESSAGE = 'The search could not start in this browser.'

const EMPTY_PROGRESS: SearchProgress = { evaluated: 0, budget: 0, best: [], rejected: [], holeScores: [] }

interface Run {
    id: number
    worker: Worker
    template: SearchRunTemplate
    formLines: number
    received: SearchProgress | null
}

export function createSearchRun(deps: { createWorker: () => Worker }, onChange: (state: SearchRunState) => void): SearchRunController {
    let state: SearchRunState = initialSearchRunState
    let runId = 0
    let run: Run | null = null
    let disposed = false

    const set = (next: SearchRunState) => {
        state = next
        onChange(state)
    }
    const end = () => {
        run?.worker.terminate()
        run = null
    }

    const handle = (mine: Run, message: SearchWorkerMessage) => {
        if (run === null || message.runId !== runId) return
        const { template, formLines } = mine
        if (message.type === 'progress') {
            mine.received = message.progress
            set({ status: 'running', progress: message.progress, template })
            return
        }
        end()
        if (message.type === 'issues') set({ status: 'issues', issues: message.issues, formLines, form: template.form })
        else if (message.type === 'done') set({ status: 'done', progress: message.progress, stoppedBy: message.stoppedBy, template })
        else set({ status: 'failed', message: message.message, progress: mine.received, template })
    }

    const start = (form: SearchForm, body: string) => {
        if (disposed) return
        runId += 1
        end()
        const composed = composeSearchTemplate(form, body)
        const directives = readSearchDirectives(body).directives
        if (directives.length > 0) {
            const issues = directives.map(({ line }) => ({ code: 'directive' as const, message: DIRECTIVE_IN_BODY_MESSAGE, line: composed.formLines + line }))
            set({ status: 'issues', issues, formLines: composed.formLines, form: copySearchForm(form) })
            return
        }
        let worker: Worker
        try {
            worker = deps.createWorker()
        } catch {
            set({ status: 'failed', message: COULD_NOT_START_MESSAGE, progress: null, template: null })
            return
        }
        const template = { durationSeconds: parseTemplateSeconds(form.durationText) ?? 0, name: form.name.trim(), form: copySearchForm(form), body, formLines: composed.formLines }
        const mine: Run = { id: runId, worker, template, formLines: composed.formLines, received: null }
        run = mine
        worker.onmessage = (event: MessageEvent<SearchWorkerMessage>) => handle(mine, event.data)
        worker.onerror = () => {
            if (run === null || mine.id !== runId) return
            end()
            set({ status: 'failed', message: COULD_NOT_START_MESSAGE, progress: mine.received, template })
        }
        const request: SearchWorkerRequest = { type: 'start', runId, templateText: composed.text }
        worker.postMessage(request)
        set({ status: 'running', progress: EMPTY_PROGRESS, template })
    }

    return {
        start,
        stop() {
            if (state.status !== 'running') return
            end()
            set({ status: 'stopped', progress: state.progress, stoppedBy: 'stopped', template: state.template })
        },
        dispose() {
            disposed = true
            end()
        },
        getState: () => state,
    }
}
