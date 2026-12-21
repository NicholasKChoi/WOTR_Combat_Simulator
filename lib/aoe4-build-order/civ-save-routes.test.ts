import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import path from 'node:path'
import type { NextApiRequest, NextApiResponse } from 'next'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { BuildOrderIssue } from './model'
import { recordingTarget } from './route-test-support'
import { ABBASID_DARK_AGE_ORDER } from './test-helpers'

let dir: string

beforeEach(() => {
    dir = mkdtempSync(path.join(tmpdir(), 'civ-save-routes-'))
    vi.stubEnv('BUILDS_STORE_ID', '')
    vi.stubEnv('BUILDS_LOCAL_DIR', dir)
})

afterEach(() => {
    vi.unstubAllEnvs()
    rmSync(dir, { recursive: true, force: true })
})

const ROUTES = {
    builds: { load: () => import('../../pages/api/aoe4-build-order/builds/index'), method: 'POST', id: undefined, headers: {} },
    'named-builds': { load: () => import('../../pages/api/aoe4-build-order/named-builds/index'), method: 'POST', id: undefined, headers: {} },
    'named-builds/[id]': {
        load: () => import('../../pages/api/aoe4-build-order/named-builds/[id]'),
        method: 'PUT',
        id: 'AbCdEfGhIjKlMnOpQrStUv',
        headers: { authorization: `Bearer ${'s'.repeat(43)}`, 'if-match': '"1"' },
    },
} as const

type RouteName = keyof typeof ROUTES

// Sends a save body to a route file and returns the status and the issues of its JSON reply.
async function save(route: RouteName, buildOrder: unknown): Promise<{ status: string; issues: BuildOrderIssue[] }> {
    const { load, method, id, headers } = ROUTES[route]
    const { default: handler } = await load()
    const { target, calls } = recordingTarget()
    const req = { method, query: { id }, headers, socket: { remoteAddress: '127.0.0.1' }, body: { buildOrder, durationSeconds: 600 } }
    await handler(req as unknown as NextApiRequest, target as unknown as NextApiResponse)
    const sent = calls.findLast((call) => call.startsWith('json '))
    return { status: calls[0], issues: sent === undefined ? [] : (JSON.parse(sent.slice('json '.length)).issues ?? []) }
}

const ROUTE_NAMES = Object.keys(ROUTES) as RouteName[]

const withBuilding = (building: string) => ({
    ...ABBASID_DARK_AGE_ORDER,
    steps: ABBASID_DARK_AGE_ORDER.steps.map((step, index) => (index === 1 ? { ...step, building } : step)),
})

describe.each(ROUTE_NAMES)('the %s save route file and the order civ', (route) => {
    it.each(['french', 'constructor'])('answers civ %s with the unknown civ issue', async (civ) => {
        const { status, issues } = await save(route, { ...ABBASID_DARK_AGE_ORDER, civ })
        expect(status).toBe('status 400')
        expect(issues).toContainEqual({ code: 'unknown-id', message: `civ: unknown civ "${civ}"` })
    })

    it('checks an Abbasid order against Abbasid data, so an English landmark is an unknown id', async () => {
        const { status, issues } = await save(route, withBuilding('abbey-of-kings'))
        expect(status).toBe('status 400')
        expect(issues).toContainEqual(expect.objectContaining({ code: 'unknown-id', step: 1, message: expect.stringContaining('unknown building "abbey-of-kings"') }))
        expect(issues.filter((found) => found.message.includes('unknown civ'))).toEqual([])
    })

    it('accepts the ids of an Abbasid-only building in an Abbasid order', async () => {
        const { issues } = await save(route, withBuilding('house-of-wisdom'))
        expect(issues.filter((found) => found.message.includes('house-of-wisdom'))).toEqual([])
    })
})
