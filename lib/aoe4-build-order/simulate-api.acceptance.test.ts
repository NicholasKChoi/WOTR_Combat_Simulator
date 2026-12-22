import type { NextApiRequest, NextApiResponse } from 'next'
import { describe, expect, it } from 'vitest'
import handler from '../../pages/api/aoe4-build-order/simulate'
import { listBuilds } from './builds'
import type { BuildOrderIssue, BuildStep, SimulationResult } from './model'
import { simulateBuildOrder } from './simulate'
import { ABBASID, ABBASID_DARK_AGE_ORDER, at, dataForCiv, inputsFor } from './test-helpers'

function send(method: string, body: unknown): { status: number; headers: Record<string, string>; body: unknown } {
    const sent = { status: 0, headers: {} as Record<string, string>, body: undefined as unknown }
    const res = {
        setHeader: (name: string, value: string) => {
            sent.headers[name] = value
            return res
        },
        status: (code: number) => {
            sent.status = code
            return res
        },
        json: (payload: unknown) => {
            sent.body = payload
        },
    }
    handler({ method, body } as NextApiRequest, res as unknown as NextApiResponse)
    return sent
}

const post = (body: unknown) => send('POST', body)

describe.each(listBuilds().map((build) => [build.name, build] as const))('simulate API with the shipped build %s', (_, build) => {
    it('answers 200 with exactly what the engine produces for the default inputs', () => {
        const data = dataForCiv(build.civ)
        const sent = post({ buildOrder: build })
        expect(sent.status).toBe(200)
        expect(JSON.stringify(sent.body)).toBe(JSON.stringify(simulateBuildOrder(build, data, inputsFor(data))))
    })

    it('answers 200 with autoHouses off, with no production-time or rally error', () => {
        expect(post({ buildOrder: build, inputs: { autoHouses: false } }).status).toBe(200)
    })
})

describe('simulate API with an order the engine would reject', () => {
    it('answers 400 for a start without a rally instead of reaching the engine', () => {
        const build = listBuilds()[0]
        const sent = post({ buildOrder: { ...build, start: {} } })
        expect(sent.status).toBe(400)
    })
})

describe('simulate API with the civ the order names', () => {
    const issuesOf = (sent: ReturnType<typeof post>) => (sent.body as { issues: BuildOrderIssue[] }).issues

    it('answers an Abbasid order with exactly what the engine produces on Abbasid data for the default inputs', () => {
        const sent = post({ buildOrder: ABBASID_DARK_AGE_ORDER })
        expect(sent.status).toBe(200)
        expect((sent.body as SimulationResult).civ).toBe('abbasid')
        expect(JSON.stringify(sent.body)).toBe(JSON.stringify(simulateBuildOrder(ABBASID_DARK_AGE_ORDER, ABBASID, inputsFor(ABBASID))))
    })

    it('checks the same order named english against English data, so its Abbasid-only building is unknown', () => {
        const sent = post({ buildOrder: { ...ABBASID_DARK_AGE_ORDER, civ: 'english' } })
        expect(sent.status).toBe(400)
        expect(issuesOf(sent)).toContainEqual(expect.objectContaining({ code: 'unknown-id', step: 1, message: expect.stringContaining('unknown building "house-of-wisdom"') }))
    })

    it('answers an Abbasid order naming boar with 400 and one unavailable-node issue, and the same order named english with 200', () => {
        const steps: BuildStep[] = [{ action: 'rally', producer: 'capital-town-center', to: 'boar' }]
        const sent = post({ buildOrder: { ...ABBASID_DARK_AGE_ORDER, steps } })
        expect(sent.status).toBe(400)
        expect(issuesOf(sent)).toEqual([{ code: 'unavailable-node', message: 'steps[0]: Abbasid Dynasty villagers cannot gather boar in to', step: 0 }])
        expect(post({ buildOrder: { ...ABBASID_DARK_AGE_ORDER, civ: 'english', steps } }).status).toBe(200)
    })

    it.each(['french', 'constructor'])('answers civ %s with the unknown civ issue', (civ) => {
        const sent = post({ buildOrder: { ...ABBASID_DARK_AGE_ORDER, civ } })
        expect(sent.status).toBe(400)
        expect(issuesOf(sent)).toContainEqual({ code: 'unknown-id', message: `civ: unknown civ "${civ}"` })
    })

    it('answers a wing research step with 200 and a result in which the wing advances the Dark Age', () => {
        const steps: BuildStep[] = [
            ...ABBASID_DARK_AGE_ORDER.steps,
            { trigger: at(120), action: 'rally', producer: 'capital-town-center', to: 'gold' },
            { action: 'research', tech: 'economic-wing' },
        ]
        const order = { ...ABBASID_DARK_AGE_ORDER, steps }
        const sent = post({ buildOrder: order, inputs: { durationSeconds: 900 } })
        expect(sent.status).toBe(200)
        const result = sent.body as SimulationResult
        expect(JSON.stringify(result)).toBe(JSON.stringify(simulateBuildOrder(order, ABBASID, inputsFor(ABBASID, { durationSeconds: 900 }))))
        const done = result.steps[5].completedAt
        expect(done).toBeLessThan(900)
        expect(result.ages).toEqual([
            { age: 1, reachedAt: 0 },
            { age: 2, reachedAt: done },
        ])
        expect(result.markers.filter((m) => m.kind === 'age-up')).toEqual([{ kind: 'age-up', label: 'Feudal', at: done }])
    })
})

describe('simulate API route answers', () => {
    it('answers GET with 405, Allow: POST and the method text', () => {
        expect(send('GET', undefined)).toStrictEqual({ status: 405, headers: { Allow: 'POST' }, body: { error: 'method GET is not allowed; use POST' } })
    })

    it('answers a body that is an array with the not-an-object 400', () => {
        const sent = post([])
        expect(sent.status).toBe(400)
        expect(sent.body).toStrictEqual({ error: 'request body: must be a JSON object', issues: [{ code: 'syntax', message: 'request body: must be a JSON object' }] })
    })
})
