import { afterEach, describe, expect, it, vi } from 'vitest'
import type { BuildSet } from '../../../lib/aoe4-build-order/build-sets'
import { createBuildSet, loadBuildSet, updateBuildSet } from './build-set-client'
import { lastCall, reply, stubFetch } from './fetch-test-helpers'
import { saveFailureMessage } from './save-build-client'

const ID = 'AAAAAAAAAAAAAAAAAAAAAA'
const MEMBERS = ['BBBBBBBBBBBBBBBBBBBBBB', 'CCCCCCCCCCCCCCCCCCCCCC']
const SECRET = 'S'.repeat(43)
const request = { name: 'Fast castle vs rush', members: MEMBERS }
const SET_PATH = `/api/aoe4-build-order/build-sets/${ID}`
const set: BuildSet = {
    version: 1,
    id: ID,
    name: request.name,
    members: MEMBERS,
    revision: 2,
    createdAt: '2026-11-10T18:00:00.000Z',
    updatedAt: '2026-11-10T19:00:00.000Z',
}
const created = { id: ID, path: `/apps/aoe4-build-order?s=${ID}`, editSecret: SECRET, revision: 1, updatedAt: set.updatedAt }
const updated = { id: ID, path: created.path, revision: 3, updatedAt: set.updatedAt }

afterEach(() => {
    vi.unstubAllGlobals()
})

const attempts: [string, (signal?: AbortSignal) => Promise<unknown>][] = [
    ['createBuildSet', (signal) => createBuildSet(request, signal)],
    ['updateBuildSet', (signal) => updateBuildSet(ID, request, SECRET, 2, signal)],
]

describe('createBuildSet', () => {
    it('posts the request to the build-sets route with the signal and returns the created body', async () => {
        const fetch = stubFetch(reply(created, 201))
        const signal = new AbortController().signal
        expect(await createBuildSet(request, signal)).toStrictEqual({ ok: true, created })
        expect(fetch).toHaveBeenCalledTimes(1)
        const [url, init] = lastCall(fetch)
        expect(url).toBe('/api/aoe4-build-order/build-sets')
        expect(init.method).toBe('POST')
        expect(JSON.parse(init.body as string)).toStrictEqual(request)
        expect(init.signal).toBe(signal)
    })

    it.each<[string, unknown, number]>([
        ['a 201 without editSecret', { ...created, editSecret: undefined }, 201],
        ['a 201 with revision 2', { ...created, revision: 2 }, 201],
        ['a 200 with a valid body', created, 200],
    ])('does not accept %s', async (_label, body, status) => {
        stubFetch(reply(body, status))
        expect(await createBuildSet(request)).toMatchObject({ ok: false, status })
    })
})

describe('updateBuildSet', () => {
    it('puts the request to the set route with a bearer secret and the quoted revision', async () => {
        const fetch = stubFetch(reply(updated, 200))
        const signal = new AbortController().signal
        expect(await updateBuildSet(ID, request, SECRET, 2, signal)).toStrictEqual({ ok: true, updated })
        expect(fetch).toHaveBeenCalledTimes(1)
        const [url, init] = lastCall(fetch)
        const headers = new Headers(init.headers)
        expect(url).toBe(SET_PATH)
        expect(init.method).toBe('PUT')
        expect(headers.get('Authorization')).toBe(`Bearer ${SECRET}`)
        expect(headers.get('If-Match')).toBe('"2"')
        expect(JSON.parse(init.body as string)).toStrictEqual(request)
        expect(init.signal).toBe(signal)
    })

    it.each<[string, unknown, number]>([
        ['a 200 whose revision is a string', { ...updated, revision: '3' }, 200],
        ['a 200 without path', { ...updated, path: undefined }, 200],
        ['a 201 with a valid body', updated, 201],
    ])('does not accept %s', async (_label, body, status) => {
        stubFetch(reply(body, status))
        expect(await updateBuildSet(ID, request, SECRET, 2)).toMatchObject({ ok: false, status })
    })
})

describe('create and update failures', () => {
    const issueBody = { issues: [{ message: 'must not be empty' }] }
    const waitBody = { error: 'slow down' }
    const cases: [string, number, Record<string, string> | undefined, unknown, string | RegExp][] = [
        ['400 with an issue', 400, undefined, issueBody, 'The set could not be saved: must not be empty'],
        ['400 without an issue', 400, undefined, {}, 'The set could not be saved. Try again.'],
        ['413', 413, undefined, {}, 'The set is too large to save.'],
        ['412', 412, undefined, {}, 'This set changed elsewhere'],
        ['401', 401, undefined, {}, 'This set cannot be edited from this browser.'],
        ['403', 403, undefined, {}, 'This set cannot be edited from this browser.'],
        ['404', 404, undefined, {}, 'This set no longer exists.'],
        ['429 with Retry-After 90', 429, { 'Retry-After': '90' }, waitBody, saveFailureMessage(429, '90', waitBody)],
        ['429 without Retry-After', 429, undefined, waitBody, saveFailureMessage(429, null, waitBody)],
        ['503', 503, undefined, waitBody, saveFailureMessage(503, null, waitBody)],
        ['500', 500, undefined, {}, 'The set could not be saved. Try again.'],
    ]

    describe.each(attempts)('%s', (_name, attempt) => {
        it.each(cases)('%s', async (_label, status, headers, body, message) => {
            stubFetch(reply(body, status, headers))
            const result = await attempt()
            expect(result).toStrictEqual({ ok: false, status, message })
            if (typeof message === 'string') expect(message).not.toMatch(/\bbuild\b/i)
        })

        it('reports a thrown fetch as network', async () => {
            stubFetch(() => Promise.reject(new TypeError('offline')))
            expect(await attempt()).toStrictEqual({ ok: false, status: 'network', message: 'The set could not be saved. Try again.' })
        })
    })

    it('reads a 429 Retry-After of 90 in minutes', async () => {
        stubFetch(reply(waitBody, 429, { 'Retry-After': '90' }))
        const result = await createBuildSet(request)
        expect(result).toMatchObject({ ok: false, message: expect.stringContaining('2 minutes') })
    })
})

describe('loadBuildSet', () => {
    it.each(['A'.repeat(21), 'A'.repeat(23), 'Zx3_k9-QaB0'])('%s is 404 without a request', async (id) => {
        const fetch = stubFetch(reply(set, 200))
        expect(await loadBuildSet(id)).toStrictEqual({ ok: false, status: 404 })
        expect(fetch).not.toHaveBeenCalled()
    })

    it('requests the set route with the given signal and returns the set', async () => {
        const fetch = stubFetch(reply(set, 200))
        const signal = new AbortController().signal
        expect(await loadBuildSet(ID, signal)).toStrictEqual({ ok: true, set })
        const [url, init] = lastCall(fetch)
        expect(url).toBe(SET_PATH)
        expect(init.signal).toBe(signal)
    })

    it('drops a secretHash the body still carries', async () => {
        stubFetch(reply({ ...set, secretHash: 'h'.repeat(43) }, 200))
        expect(await loadBuildSet(ID)).toStrictEqual({ ok: true, set })
    })

    it.each<[string, unknown, number, number | 'network']>([
        ['a server 404', { error: 'none' }, 404, 404],
        ['a 500', { error: 'boom' }, 500, 500],
        ['a 200 with no members', { ...set, members: [] }, 200, 200],
        ['a 200 with four members', { ...set, members: [...MEMBERS, MEMBERS[0], MEMBERS[1]] }, 200, 200],
        ['a 200 without revision', { ...set, revision: undefined }, 200, 200],
        ['a 200 with a non-string name', { ...set, name: 7 }, 200, 200],
    ])('%s fails with the status the server answered', async (_label, body, status, expected) => {
        stubFetch(reply(body, status))
        expect(await loadBuildSet(ID)).toStrictEqual({ ok: false, status: expected })
    })

    it('fails with network when fetch throws', async () => {
        stubFetch(() => Promise.reject(new TypeError('offline')))
        expect(await loadBuildSet(ID)).toStrictEqual({ ok: false, status: 'network' })
    })
})
