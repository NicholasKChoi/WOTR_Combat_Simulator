import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { afterEach, describe, expect, it, vi } from 'vitest'
import type { SimulateRequest, SimulateResponse } from '../../../lib/aoe4-build-order/api'
import { civCatalog } from '../../../lib/aoe4-build-order/civ-catalog'
import { SIM_INPUT_BOUNDS } from '../../../lib/aoe4-build-order/schema'
import { createSetRunsController, useSetRuns, type SetMember, type SetRunPosition, type SetRuns } from './use-set-runs'

const catalogs = { english: civCatalog('english'), abbasid: civCatalog('abbasid') }

const VALID = 'start -> sheep'
const OTHER = 'start -> sheep\nproduce villager from capital-town-center'
const INVALID = 'start -> sheep\nproduce knigt from stable'

const member = (position: SetRunPosition, text = VALID, durationSeconds = 1200, name = `Build ${position}`): SetMember => ({ position, name, text, durationSeconds })
const unavailable = (position: SetRunPosition): SetMember => ({ position, unavailable: true })

function reply(status: number, body: unknown): Response {
    return { ok: status >= 200 && status < 300, status, json: () => Promise.resolve(body) } as Response
}

const result = (name: string) => ({ name }) as unknown as SimulateResponse
const rejection = { issues: [{ code: 'invalid', message: 'rejected by the server', line: 1 }] }

async function settle(): Promise<void> {
    for (let i = 0; i < 10; i++) await Promise.resolve()
}

interface Call {
    request: SimulateRequest
    signal: AbortSignal
    resolve(response: Response): void
    reject(reason: unknown): void
}

function setup(perCiv: typeof catalogs = catalogs) {
    const calls: Call[] = []
    const post = vi.fn(
        (request: SimulateRequest, signal: AbortSignal) =>
            new Promise<Response>((resolve, reject) => {
                calls.push({ request, signal, resolve, reject })
            }),
    )
    const onChange = vi.fn<(runs: SetRuns) => void>()
    const controller = createSetRunsController({ catalogs: perCiv, post }, onChange)
    const answer = async (index: number, response: Response) => {
        calls[index].resolve(response)
        await settle()
    }
    return { controller, calls, post, onChange, answer }
}

afterEach(() => {
    vi.unstubAllGlobals()
})

describe('createSetRunsController statuses', () => {
    it('reports running with a null result, then ok with the reply result', async () => {
        const { controller, post, answer } = setup()
        controller.setMembers([member(2)])
        expect(controller.getRuns()).toEqual({ 2: { status: 'running', result: null } })
        expect(post).toHaveBeenCalledTimes(1)
        await answer(0, reply(200, result('a')))
        expect(controller.getRuns()).toEqual({ 2: { status: 'ok', result: result('a') } })
    })

    it('reports an unavailable member with a null result and posts nothing', () => {
        const { controller, post } = setup()
        controller.setMembers([unavailable(2)])
        expect(controller.getRuns()).toEqual({ 2: { status: 'unavailable', result: null } })
        expect(post).not.toHaveBeenCalled()
    })

    it.each([
        ['text that does not convert', INVALID, 1200],
        ['a fractional duration', VALID, 1200.5],
        ['a duration below the bound', VALID, SIM_INPUT_BOUNDS.durationSeconds.min - 1],
        ['a duration above the bound', VALID, SIM_INPUT_BOUNDS.durationSeconds.max + 1],
        ['a duration that is not a number', VALID, Number.NaN],
    ])('reports %s as failed and posts nothing', (_name, text, durationSeconds) => {
        const { controller, post } = setup()
        controller.setMembers([member(1, text, durationSeconds)])
        expect(controller.getRuns()).toEqual({ 1: { status: 'failed', result: null } })
        expect(post).not.toHaveBeenCalled()
    })
})

describe('createSetRunsController failures and the cache of them', () => {
    it.each([
        ['a 400 with rejection issues', () => reply(400, rejection)],
        ['a 400 whose body is not JSON', () => ({ ok: false, status: 400, json: () => Promise.reject(new SyntaxError('bad')) }) as Response],
        ['a 400 with empty issues', () => reply(400, { issues: [] })],
    ])('caches %s as failed and makes no new post for the same text and duration', async (_name, make) => {
        const { controller, post, answer } = setup()
        controller.setMembers([member(1)])
        await answer(0, make())
        expect(controller.getRuns()).toEqual({ 1: { status: 'failed', result: null } })
        controller.setMembers([])
        controller.setMembers([member(3)])
        expect(controller.getRuns()).toEqual({ 3: { status: 'failed', result: null } })
        expect(post).toHaveBeenCalledTimes(1)
    })

    it.each([
        ['a 500 reply', (call: Call) => call.resolve(reply(500, {}))],
        ['a thrown error', (call: Call) => call.reject(new TypeError('network'))],
    ])('reports %s as failed and requests it again for a later list', async (_name, fail) => {
        const { controller, calls, post } = setup()
        controller.setMembers([member(1)])
        fail(calls[0])
        await settle()
        expect(controller.getRuns()).toEqual({ 1: { status: 'failed', result: null } })
        controller.setMembers([member(1)])
        expect(post).toHaveBeenCalledTimes(2)
        expect(controller.getRuns()).toEqual({ 1: { status: 'running', result: null } })
    })
})

describe('createSetRunsController cache', () => {
    it('answers a removed then re-added member, and the same build at another position, without a new post', async () => {
        const { controller, post, answer } = setup()
        controller.setMembers([member(1, VALID, 1200, 'First')])
        await answer(0, reply(200, result('a')))
        controller.setMembers([member(2, OTHER)])
        controller.setMembers([member(1, VALID, 1200, 'First')])
        expect(controller.getRuns()).toEqual({ 1: { status: 'ok', result: result('a') } })
        controller.setMembers([member(3, VALID, 1200, 'Renamed')])
        expect(controller.getRuns()).toEqual({ 3: { status: 'ok', result: result('a') } })
        expect(post).toHaveBeenCalledTimes(2)
    })

    it('shares one post between members with the same text and duration, but not a different duration', async () => {
        const { controller, post, calls, answer } = setup()
        controller.setMembers([member(1, VALID, 1200, 'A'), member(2, VALID, 1200, 'B'), member(3, VALID, 900, 'C')])
        expect(post).toHaveBeenCalledTimes(2)
        expect(calls.map((call) => call.request.inputs?.durationSeconds)).toEqual([1200, 900])
        await answer(0, reply(200, result('shared')))
        await answer(1, reply(200, result('other')))
        expect(controller.getRuns()).toEqual({
            1: { status: 'ok', result: result('shared') },
            2: { status: 'ok', result: result('shared') },
            3: { status: 'ok', result: result('other') },
        })
    })
})

describe('createSetRunsController aborts', () => {
    it('aborts a request no member needs and drops its late reply, even from a post that ignores the signal', async () => {
        const { controller, calls, answer } = setup()
        controller.setMembers([member(1)])
        controller.setMembers([member(1, OTHER)])
        expect(calls.map((call) => call.signal.aborted)).toEqual([true, false])
        await answer(0, reply(200, result('late')))
        expect(controller.getRuns()).toEqual({ 1: { status: 'running', result: null } })
    })

    it('a request re-added after being dropped gets a fresh post and ignores the old reply', async () => {
        const { controller, calls, post, answer } = setup()
        controller.setMembers([member(1)])
        controller.setMembers([])
        controller.setMembers([member(1)])
        expect(post).toHaveBeenCalledTimes(2)
        await answer(0, reply(200, result('old')))
        expect(controller.getRuns()).toEqual({ 1: { status: 'running', result: null } })
        await answer(1, reply(200, result('new')))
        expect(controller.getRuns()).toEqual({ 1: { status: 'ok', result: result('new') } })
    })

    it('keeps a request some member still needs: not aborted, not posted again, reply applied', async () => {
        const { controller, calls, post, answer } = setup()
        controller.setMembers([member(1), member(2, OTHER)])
        controller.setMembers([member(3), member(1, OTHER)])
        expect(post).toHaveBeenCalledTimes(2)
        expect(calls.map((call) => call.signal.aborted)).toEqual([false, false])
        await answer(0, reply(200, result('kept')))
        expect(controller.getRuns()[3]).toEqual({ status: 'ok', result: result('kept') })
    })
})

describe('createSetRunsController dispose', () => {
    it('aborts in-flight requests, drops a later reply and posts nothing for a later list', async () => {
        const { controller, calls, post, onChange, answer } = setup()
        controller.setMembers([member(1)])
        onChange.mockClear()
        controller.dispose()
        expect(calls[0].signal.aborted).toBe(true)
        await answer(0, reply(200, result('late')))
        controller.setMembers([member(2, OTHER)])
        expect(post).toHaveBeenCalledTimes(1)
        expect(onChange).not.toHaveBeenCalled()
    })
})

describe('createSetRunsController positions', () => {
    it('keys entries by the position of their own member and drops only a removed position', async () => {
        const { controller, answer } = setup()
        controller.setMembers([unavailable(1), member(2), member(3, OTHER)])
        await answer(0, reply(200, result('two')))
        await answer(1, reply(200, result('three')))
        expect(controller.getRuns()).toEqual({
            1: { status: 'unavailable', result: null },
            2: { status: 'ok', result: result('two') },
            3: { status: 'ok', result: result('three') },
        })
        controller.setMembers([unavailable(1), member(3, OTHER)])
        expect(controller.getRuns()).toEqual({
            1: { status: 'unavailable', result: null },
            3: { status: 'ok', result: result('three') },
        })
    })
})

describe('createSetRunsController onChange', () => {
    it('is not called for an identical list or one that differs only in a name', async () => {
        const { controller, onChange, answer } = setup()
        controller.setMembers([member(1, VALID, 1200, 'A')])
        await answer(0, reply(200, result('a')))
        expect(onChange).toHaveBeenCalledTimes(2)
        onChange.mockClear()
        controller.setMembers([member(1, VALID, 1200, 'A')])
        controller.setMembers([member(1, VALID, 1200, 'Renamed')])
        expect(onChange).not.toHaveBeenCalled()
    })

    it('is called when a status or a result changes', async () => {
        const { controller, onChange, answer } = setup()
        controller.setMembers([member(1), member(2, OTHER)])
        expect(onChange).toHaveBeenLastCalledWith({ 1: { status: 'running', result: null }, 2: { status: 'running', result: null } })
        await answer(0, reply(200, result('a')))
        expect(onChange).toHaveBeenLastCalledWith({ 1: { status: 'ok', result: result('a') }, 2: { status: 'running', result: null } })
        await answer(1, reply(200, result('b')))
        controller.setMembers([member(1, OTHER), member(2, OTHER)])
        expect(onChange).toHaveBeenLastCalledWith({ 1: { status: 'ok', result: result('b') }, 2: { status: 'ok', result: result('b') } })
        expect(onChange).toHaveBeenCalledTimes(4)
    })
})

describe('useSetRuns', () => {
    function Probe({ members }: { members: SetMember[] }) {
        return createElement('span', null, JSON.stringify(useSetRuns(members, catalogs)))
    }

    it('returns no entries and posts nothing while rendering', () => {
        const fetch = vi.fn()
        vi.stubGlobal('fetch', fetch)
        expect(renderToStaticMarkup(createElement(Probe, { members: [] }))).toBe('<span>{}</span>')
        expect(renderToStaticMarkup(createElement(Probe, { members: [member(1), member(2, OTHER)] }))).toBe('<span>{}</span>')
        expect(fetch).not.toHaveBeenCalled()
    })
})

describe('createSetRunsController mixed civs', () => {
    const ABBASID_ONLY = 'civ: abbasid\nstart -> sheep\nbuild house-of-wisdom from wood'
    it('runs each member on its own civ and ends both ok', async () => {
        const single = setup({ ...catalogs, abbasid: catalogs.english })
        single.controller.setMembers([member(2, ABBASID_ONLY)])
        expect(single.controller.getRuns()).toEqual({ 2: { status: 'failed', result: null } })
        const { controller, calls, answer } = setup()
        controller.setMembers([member(1), member(2, ABBASID_ONLY)])
        expect(calls.map((call) => call.request.buildOrder.civ)).toEqual(['english', 'abbasid'])
        await answer(0, reply(200, result('a')))
        await answer(1, reply(200, result('b')))
        expect(controller.getRuns()).toEqual({ 1: { status: 'ok', result: result('a') }, 2: { status: 'ok', result: result('b') } })
    })
})
