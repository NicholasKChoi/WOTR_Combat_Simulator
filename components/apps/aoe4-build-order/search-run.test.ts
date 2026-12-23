import { describe, expect, it, vi } from 'vitest'
import { composeSearchTemplate, DEFAULT_SEARCH_FORM, locateTemplateIssue } from '../../../lib/aoe4-build-order/search/template-form'
import type { SearchForm } from '../../../lib/aoe4-build-order/search/template-form'
import type { TemplateIssue } from '../../../lib/aoe4-build-order/search/template'
import { BEST_ROWS as PROTOCOL_BEST_ROWS } from '../../../lib/aoe4-build-order/search/worker-protocol'
import type { SearchProgress, SearchWorkerMessage, SearchWorkerRequest } from '../../../lib/aoe4-build-order/search/worker-protocol'
import { BEST_ROWS, createSearchRun, DIRECTIVE_IN_BODY_MESSAGE } from './search-run'
import type { SearchRunState } from './search-run'

class FakeWorker {
    posts: SearchWorkerRequest[] = []
    terminated = 0
    onmessage: ((event: MessageEvent<SearchWorkerMessage>) => void) | null = null
    onerror: ((event: ErrorEvent) => void) | null = null

    postMessage(request: SearchWorkerRequest) {
        this.posts.push(request)
    }

    terminate() {
        this.terminated += 1
    }

    emit(message: SearchWorkerMessage) {
        this.onmessage?.({ data: message } as MessageEvent<SearchWorkerMessage>)
    }

    fail() {
        this.onerror?.({} as ErrorEvent)
    }
}

const BODY = 'start -> sheep'
const FORM: SearchForm = { ...DEFAULT_SEARCH_FORM, holes: [{ name: 'F', values: '5..10', start: '' }], durationText: '15:30', name: '  A  ' }
const RUN_TEMPLATE = { durationSeconds: 930, name: 'A', form: FORM, body: BODY, formLines: composeSearchTemplate(FORM, BODY).formLines }
const progressOf = (evaluated: number, budget = 50): SearchProgress => ({ evaluated, budget, best: [], rejected: [{ kind: 'age', count: evaluated }], holeScores: [] })
const issueAt = (line: number): TemplateIssue => ({ code: 'hole', message: 'bad hole', line })

function harness(createWorker?: () => FakeWorker) {
    const workers: FakeWorker[] = []
    const states: SearchRunState[] = []
    const make = vi.fn(() => {
        const worker = createWorker?.() ?? new FakeWorker()
        workers.push(worker)
        return worker
    })
    const controller = createSearchRun({ createWorker: () => make() as unknown as Worker }, (state) => states.push(state))
    return { controller, workers, states, make, last: () => workers[workers.length - 1] }
}

const runningWith = (progress: SearchProgress) => expect.objectContaining({ status: 'running', progress })

describe('createSearchRun start', () => {
    it('starts idle', () => {
        expect(harness().controller.getState()).toEqual({ status: 'idle' })
    })

    it('posts one start request with the composed template and a new runId per start, and enters running with an empty progress', () => {
        const { controller, workers, states } = harness()
        controller.start(FORM, BODY)
        const first = workers[0].posts
        expect(first).toEqual([{ type: 'start', runId: expect.any(Number), templateText: composeSearchTemplate(FORM, BODY).text }])
        expect(controller.getState()).toEqual({
            status: 'running',
            progress: { evaluated: 0, budget: 0, best: [], rejected: [], holeScores: [] },
            template: RUN_TEMPLATE,
        })
        expect(states).toHaveLength(1)
        controller.start(FORM, BODY)
        expect(workers[1].posts).toHaveLength(1)
        expect(workers[1].posts[0].runId).not.toBe(first[0].runId)
        expect(workers[0].terminated).toBe(1)
    })

    it('keeps the form as it was at start when the passed form changes later', () => {
        const { controller } = harness()
        const form: SearchForm = { ...FORM, holes: [{ ...FORM.holes[0] }], ageBy: { ...FORM.ageBy } }
        controller.start(form, BODY)
        form.holes[0].name = 'changed'
        form.ageBy[2] = '9:00'
        form.category = 'villagers'
        const state = controller.getState()
        if (state.status !== 'running') throw new Error('expected running')
        expect(state.template.form).toEqual(FORM)
    })

    it('keeps the searched body and the composed formLines when the form is edited after start', () => {
        const { controller } = harness()
        const form: SearchForm = { ...FORM, holes: [{ ...FORM.holes[0] }] }
        controller.start(form, BODY)
        form.holes.push({ name: 'G', values: '1..2', start: '' })
        form.durationText = '10:00'
        const state = controller.getState()
        if (state.status !== 'running') throw new Error('expected running')
        expect(composeSearchTemplate(form, BODY).formLines).not.toBe(composeSearchTemplate(FORM, BODY).formLines)
        expect(state.template).toMatchObject({ body: BODY, formLines: composeSearchTemplate(FORM, BODY).formLines })
    })

    it('gives durationSeconds 0 for a duration that does not parse', () => {
        const { controller } = harness()
        controller.start({ ...FORM, durationText: 'abc' }, BODY)
        expect(controller.getState()).toMatchObject({ status: 'running', template: { durationSeconds: 0 } })
    })
})

describe('createSearchRun messages', () => {
    it('replaces the progress on each progress message', () => {
        const { controller, last } = harness()
        controller.start(FORM, BODY)
        const runId = last().posts[0].runId
        last().emit({ type: 'progress', runId, progress: progressOf(3) })
        last().emit({ type: 'progress', runId, progress: progressOf(7) })
        expect(controller.getState()).toEqual(runningWith(progressOf(7)))
    })

    it.each(['budget', 'exhausted'] as const)('gives done with the progress and stoppedBy %s and terminates the worker', (stoppedBy) => {
        const { controller, last } = harness()
        controller.start(FORM, BODY)
        last().emit({ type: 'done', runId: last().posts[0].runId, progress: progressOf(9), stoppedBy })
        expect(controller.getState()).toMatchObject({ status: 'done', progress: progressOf(9), stoppedBy, template: { name: 'A' } })
        expect(last().terminated).toBe(1)
    })

    it('gives issues with the issues, formLines and the form at start, and terminates the worker', () => {
        const { controller, last } = harness()
        const form = { ...FORM, holes: FORM.holes.map((h) => ({ ...h })) }
        controller.start(form, BODY)
        form.name = 'changed'
        form.holes[0].name = 'changed'
        const issues = [issueAt(2)]
        last().emit({ type: 'issues', runId: last().posts[0].runId, issues })
        expect(controller.getState()).toEqual({ status: 'issues', issues, formLines: composeSearchTemplate(FORM, BODY).formLines, form: FORM })
        expect(last().terminated).toBe(1)
    })

    it('gives failed with the message, the last progress and the template on an error message, and terminates the worker', () => {
        const { controller, last } = harness()
        controller.start(FORM, BODY)
        const runId = last().posts[0].runId
        last().emit({ type: 'progress', runId, progress: progressOf(4) })
        last().emit({ type: 'progress', runId, progress: progressOf(5) })
        last().emit({ type: 'error', runId, message: 'boom' })
        expect(controller.getState()).toEqual({ status: 'failed', message: 'boom', progress: progressOf(5), template: RUN_TEMPLATE })
        expect(last().terminated).toBe(1)
    })

    it('gives a null progress when the error comes before any progress message', () => {
        const { controller, last } = harness()
        controller.start(FORM, BODY)
        last().emit({ type: 'error', runId: last().posts[0].runId, message: 'boom' })
        expect(controller.getState()).toMatchObject({ status: 'failed', progress: null, template: { name: 'A' } })
    })

    it('reports a start, a progress and a done to onChange with the new state', () => {
        const { controller, last, states } = harness()
        controller.start(FORM, BODY)
        const runId = last().posts[0].runId
        last().emit({ type: 'progress', runId, progress: progressOf(1) })
        last().emit({ type: 'done', runId, progress: progressOf(2), stoppedBy: 'budget' })
        expect(states.map((state) => state.status)).toEqual(['running', 'running', 'done'])
        expect(states[2]).toBe(controller.getState())
    })
})

describe('createSearchRun stale messages', () => {
    it('ignores messages and onerror from the worker of a previous run after a second start', () => {
        const { controller, workers } = harness()
        controller.start(FORM, BODY)
        controller.start(FORM, BODY)
        const [old, current] = workers
        const before = controller.getState()
        old.emit({ type: 'progress', runId: old.posts[0].runId, progress: progressOf(8) })
        old.emit({ type: 'done', runId: old.posts[0].runId, progress: progressOf(9), stoppedBy: 'budget' })
        old.emit({ type: 'error', runId: old.posts[0].runId, message: 'old' })
        old.fail()
        expect(controller.getState()).toBe(before)
        current.emit({ type: 'progress', runId: current.posts[0].runId, progress: progressOf(2) })
        expect(controller.getState()).toEqual(runningWith(progressOf(2)))
    })

    it('ignores a message whose runId is not the current one even from the current worker', () => {
        const { controller, last } = harness()
        controller.start(FORM, BODY)
        const runId = last().posts[0].runId
        last().emit({ type: 'done', runId: runId + 1, progress: progressOf(9), stoppedBy: 'budget' })
        expect(controller.getState()).toMatchObject({ status: 'running' })
        expect(last().terminated).toBe(0)
    })

    it('ignores messages after stop and after dispose, and a start after dispose', () => {
        const stopped = harness()
        stopped.controller.start(FORM, BODY)
        stopped.controller.stop()
        stopped.last().emit({ type: 'progress', runId: stopped.last().posts[0].runId, progress: progressOf(6) })
        expect(stopped.controller.getState()).toMatchObject({ status: 'stopped', progress: { evaluated: 0 } })

        const disposed = harness()
        disposed.controller.start(FORM, BODY)
        disposed.controller.dispose()
        disposed.last().emit({ type: 'progress', runId: disposed.last().posts[0].runId, progress: progressOf(6) })
        disposed.last().fail()
        disposed.controller.start(FORM, BODY)
        expect(disposed.controller.getState()).toMatchObject({ status: 'running', progress: { evaluated: 0 } })
        expect(disposed.workers).toHaveLength(1)
    })
})

describe('createSearchRun stop and dispose', () => {
    it('terminates the worker and gives stopped with the last progress and stoppedBy stopped', () => {
        const { controller, last } = harness()
        controller.start(FORM, BODY)
        last().emit({ type: 'progress', runId: last().posts[0].runId, progress: progressOf(6) })
        controller.stop()
        expect(controller.getState()).toEqual({ status: 'stopped', progress: progressOf(6), stoppedBy: 'stopped', template: RUN_TEMPLATE })
        expect(last().terminated).toBe(1)
    })

    it.each(['idle', 'done', 'issues', 'stopped'])('does nothing for stop when the state is %s', (kind) => {
        const { controller, last, states } = harness()
        if (kind === 'done') {
            controller.start(FORM, BODY)
            last().emit({ type: 'done', runId: last().posts[0].runId, progress: progressOf(1), stoppedBy: 'budget' })
        } else if (kind === 'issues') controller.start(FORM, '#search seed 2')
        else if (kind === 'stopped') {
            controller.start(FORM, BODY)
            controller.stop()
        }
        const state = controller.getState()
        const changes = states.length
        controller.stop()
        expect(controller.getState()).toBe(state)
        expect(states).toHaveLength(changes)
    })

    it('terminates a running worker on dispose', () => {
        const { controller, last } = harness()
        controller.start(FORM, BODY)
        controller.dispose()
        expect(last().terminated).toBe(1)
    })
})

describe('createSearchRun failures', () => {
    const failing = () => {
        let calls = 0
        return harness(() => {
            calls += 1
            if (calls === 2) throw new Error('no workers')
            return new FakeWorker()
        })
    }

    it('gives failed with null progress and template when createWorker throws, even after an earlier run left a progress', () => {
        const { controller, last } = failing()
        controller.start(FORM, BODY)
        last().emit({ type: 'progress', runId: last().posts[0].runId, progress: progressOf(6) })
        controller.start(FORM, BODY)
        expect(controller.getState()).toEqual({ status: 'failed', message: 'The search could not start in this browser.', progress: null, template: null })
        expect(last().terminated).toBe(1)
        controller.stop()
        expect(controller.getState().status).toBe('failed')
    })

    it('gives failed with the last progress and the template on onerror, terminating the worker', () => {
        const { controller, last } = harness()
        controller.start(FORM, BODY)
        last().emit({ type: 'progress', runId: last().posts[0].runId, progress: progressOf(6) })
        last().fail()
        expect(controller.getState()).toEqual({ status: 'failed', message: 'The search could not start in this browser.', progress: progressOf(6), template: RUN_TEMPLATE })
        expect(last().terminated).toBe(1)
    })

    it('gives failed with a null progress on onerror before any progress message', () => {
        const { controller, last } = harness()
        controller.start(FORM, BODY)
        last().fail()
        expect(controller.getState()).toMatchObject({ status: 'failed', progress: null, template: { name: 'A' } })
    })
})

describe('createSearchRun #search lines in the body', () => {
    const BODY_WITH_DIRECTIVES = ['#if F', '#search seed 3', '#end', 'start -> sheep', '#search budget 4'].join('\n')

    it('gives one directive issue per #search body line at the template line, and creates no worker', () => {
        const { controller, make } = harness()
        const form = { ...FORM, holes: FORM.holes.map((h) => ({ ...h })) }
        controller.start(form, BODY_WITH_DIRECTIVES)
        form.name = 'changed'
        form.holes[0].name = 'changed'
        const { formLines } = composeSearchTemplate(FORM, BODY_WITH_DIRECTIVES)
        const state = controller.getState()
        expect(state).toEqual({
            status: 'issues',
            formLines,
            form: FORM,
            issues: [
                { code: 'directive', message: DIRECTIVE_IN_BODY_MESSAGE, line: formLines + 2 },
                { code: 'directive', message: DIRECTIVE_IN_BODY_MESSAGE, line: formLines + 5 },
            ],
        })
        expect(DIRECTIVE_IN_BODY_MESSAGE).toBe('Move this line into the search form (use "Move #search lines to the form").')
        expect(make).not.toHaveBeenCalled()
        if (state.status !== 'issues') throw new Error('expected issues')
        expect(state.issues.map((issue) => locateTemplateIssue(issue, formLines, FORM))).toEqual([
            { where: 'body', line: 2 },
            { where: 'body', line: 5 },
        ])
    })

    it('terminates the running worker, and ignores its messages and onerror afterwards', () => {
        const { controller, last, make } = harness()
        controller.start(FORM, BODY)
        const old = last()
        const runId = old.posts[0].runId
        controller.start(FORM, BODY_WITH_DIRECTIVES)
        const state = controller.getState()
        expect(state.status).toBe('issues')
        expect(old.terminated).toBe(1)
        old.emit({ type: 'progress', runId, progress: progressOf(3) })
        old.emit({ type: 'done', runId, progress: progressOf(3), stoppedBy: 'budget' })
        old.emit({ type: 'error', runId, message: 'late' })
        old.fail()
        expect(controller.getState()).toBe(state)
        expect(make).toHaveBeenCalledTimes(1)
    })
})

describe('BEST_ROWS', () => {
    it('is the protocol module constant, re-exported', () => {
        expect(BEST_ROWS).toBe(PROTOCOL_BEST_ROWS)
    })
})
