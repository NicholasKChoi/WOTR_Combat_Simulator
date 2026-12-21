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
async function callRoute(file: 'index' | '[id]', request: { method: string; id?: string; headers?: Record<string, string>; body?: unknown }) {
    const { default: handler } = file === 'index' ? await import('../../pages/api/aoe4-build-order/build-sets/index') : await import('../../pages/api/aoe4-build-order/build-sets/[id]')
    const { target, calls } = recordingTarget()
    const req = { method: request.method, query: { id: request.id }, headers: request.headers ?? {}, socket: { remoteAddress: '127.0.0.1' }, body: request.body }
    await handler(req as unknown as NextApiRequest, target as unknown as NextApiResponse)
    return calls
}

const callSetRoute = (method: string) => callRoute('[id]', { method, id: SET_ID })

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

describe('the build-sets route files and the game patch', () => {
    // The JSON body a route sent, from the recorded json or end call.
    const sentBody = (calls: string[]) => JSON.parse(calls.findLast((call) => /^(json|end) /.test(call))!.replace(/^(json|end) /, ''))

    it("stamps the default civ catalog's patch on a create through index and on a PUT through [id]", async () => {
        vi.stubEnv('VERCEL', undefined)
        vi.stubEnv('VERCEL_ENV', undefined)
        vi.doMock('./civ-catalog', () => ({ civCatalog: (civ: string) => ({ dataPatch: civ === 'english' ? '99.0.1' : 'not the default civ' }) }))
        const store = createFileBuildStore(dir, 'development')

        const created = await callRoute('index', { method: 'POST', body: { name: 'Set', members: ['AbCdEfGhIjKlMnOpQrStUv'] } })
        expect(created[0]).toBe('status 201')
        const { id, editSecret } = sentBody(created)
        expect((await store.getSet(id))?.value).toMatchObject({ dataPatch: '99.0.1' })

        vi.doMock('./civ-catalog', () => ({ civCatalog: (civ: string) => ({ dataPatch: civ === 'english' ? '99.0.2' : 'not the default civ' }) }))
        vi.resetModules()
        const headers = { authorization: `Bearer ${editSecret}`, 'if-match': '"1"' }
        expect((await callRoute('[id]', { method: 'PUT', id, headers, body: { name: 'Set', members: ['AbCdEfGhIjKlMnOpQrStUv'] } }))[0]).toBe('status 200')
        expect((await store.getSet(id))?.value).toMatchObject({ dataPatch: '99.0.2', revision: 2 })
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
