import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import path from 'node:path'
import type { NextApiRequest, NextApiResponse } from 'next'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { createFileBuildStore } from './build-store'
import { recordingTarget } from './route-test-support'

const SET_ID = 'St3_k9-QaB0Nm3_k9-QaB0'
const STORED_SET = { version: 1, name: 'Stored', members: ['AbCdEfGhIjKlMnOpQrStUv'], revision: 1, createdAt: '2026-12-01T18:00:00.000Z', updatedAt: '2026-12-01T18:00:00.000Z', secretHash: 'h'.repeat(43) }

let dir: string

beforeEach(() => {
    dir = mkdtempSync(path.join(tmpdir(), 'build-sets-api-'))
    vi.resetModules()
    vi.stubEnv('BUILDS_STORE_ID', '')
    vi.stubEnv('BUILDS_LOCAL_DIR', dir)
})

afterEach(() => {
    vi.unstubAllEnvs()
    rmSync(dir, { recursive: true, force: true })
})

// Imports the route file after the env stubs, so the store it builds from process.env sees them.
async function callSetRoute(method: string) {
    const { default: handler } = await import('../../pages/api/aoe4-build-order/build-sets/[id]')
    const { target, calls } = recordingTarget()
    const req = { method, query: { id: SET_ID }, headers: {}, socket: { remoteAddress: '127.0.0.1' }, body: undefined }
    await handler(req as unknown as NextApiRequest, target as unknown as NextApiResponse)
    return calls
}

const REFUSED_DELETE = ['status 405', 'header Allow=GET, PUT', `json ${JSON.stringify({ error: 'method DELETE is not allowed; use GET or PUT' })}`]

describe('the build-sets/[id] route file', () => {
    it('answers DELETE with 405 and Allow: GET, PUT under VERCEL_ENV=production, and the stored set stays readable', async () => {
        vi.stubEnv('VERCEL_ENV', 'production')
        await createFileBuildStore(dir, 'production').createSet(SET_ID, JSON.stringify(STORED_SET))
        expect(await callSetRoute('DELETE')).toStrictEqual(REFUSED_DELETE)
        expect((await callSetRoute('GET'))[0]).toBe('status 200')
    })

    it('answers DELETE with 405 and Allow: GET, PUT when VERCEL is set without VERCEL_ENV', async () => {
        vi.stubEnv('VERCEL', '1')
        vi.stubEnv('VERCEL_ENV', undefined)
        expect(await callSetRoute('DELETE')).toStrictEqual(REFUSED_DELETE)
    })

    it('answers DELETE with 204 outside production and deletes the set', async () => {
        vi.stubEnv('VERCEL', undefined)
        vi.stubEnv('VERCEL_ENV', undefined)
        const store = createFileBuildStore(dir, 'development')
        await store.createSet(SET_ID, JSON.stringify(STORED_SET))
        expect(await callSetRoute('DELETE')).toStrictEqual(['status 204', 'end'])
        expect(await store.getSet(SET_ID)).toBeNull()
    })
})

describe('the build-sets route files', () => {
    it.each([
        ['index', () => import('../../pages/api/aoe4-build-order/build-sets/index')],
        ['[id]', () => import('../../pages/api/aoe4-build-order/build-sets/[id]')],
    ])('%s sets the 16 kb body parser limit', async (_file, load) => {
        expect((await load()).config.api.bodyParser.sizeLimit).toBe('16kb')
    })
})
