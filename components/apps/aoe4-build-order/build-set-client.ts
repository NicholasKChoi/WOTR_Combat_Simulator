import { z } from 'zod'
import {
    BUILD_SET_ID_PATTERN,
    storedBuildSetSchema,
    type BuildSet,
    type BuildSetRequest,
    type CreateBuildSetResponse,
    type UpdateBuildSetResponse,
} from '../../../lib/aoe4-build-order/build-sets'
import type { BuildSetListResponse } from '../../../lib/aoe4-build-order/build-set-list'
import { CIV_IDS, type CivId } from '../../../lib/aoe4-build-order/model'
import { revisionEtag } from '../../../lib/aoe4-build-order/named-builds'
import { fetchJson, getJson, sendJson, type JsonReply } from './build-fetch'
import { isCreateResponse, isUpdateResponse } from './named-build-client'
import { firstIssueMessage, saveFailureMessage } from './save-build-client'

const BUILD_SETS_PATH = '/api/aoe4-build-order/build-sets'

export type BuildSetFailure = { ok: false; status: number | 'network'; message: string }

const buildSetBodySchema = storedBuildSetSchema.omit({ secretHash: true }).extend({ id: z.string().regex(BUILD_SET_ID_PATTERN) })

const GENERIC_FAILURE = 'The set could not be saved. Try again.'

function failureMessage(reply: JsonReply): string {
    switch (reply.status) {
        case 400: {
            const issue = firstIssueMessage(reply.body)
            return issue === null ? GENERIC_FAILURE : `The set could not be saved: ${issue}`
        }
        case 401:
        case 403:
            return 'This set cannot be edited from this browser.'
        case 404:
            return 'This set no longer exists.'
        case 412:
            return 'This set changed elsewhere'
        case 413:
            return 'The set is too large to save.'
        case 429:
        case 503:
            return saveFailureMessage(reply.status, reply.retryAfter, reply.body)
        default:
            return GENERIC_FAILURE
    }
}

const failureOf = (reply: JsonReply): BuildSetFailure => ({ ok: false, status: reply.status ?? 'network', message: failureMessage(reply) })

export async function createBuildSet(
    request: BuildSetRequest,
    signal?: AbortSignal,
): Promise<{ ok: true; created: CreateBuildSetResponse } | BuildSetFailure> {
    const reply = await sendJson(BUILD_SETS_PATH, { method: 'POST', body: request }, signal)
    return reply.status === 201 && isCreateResponse(reply.body) ? { ok: true, created: reply.body } : failureOf(reply)
}

export async function updateBuildSet(
    id: string,
    request: BuildSetRequest,
    editSecret: string,
    revision: number,
    signal?: AbortSignal,
): Promise<{ ok: true; updated: UpdateBuildSetResponse } | BuildSetFailure> {
    const headers = { Authorization: `Bearer ${editSecret}`, 'If-Match': revisionEtag(revision) }
    const reply = await sendJson(`${BUILD_SETS_PATH}/${id}`, { method: 'PUT', headers, body: request }, signal)
    return reply.status === 200 && isUpdateResponse(reply.body) ? { ok: true, updated: reply.body } : failureOf(reply)
}

export async function loadBuildSet(id: string, signal?: AbortSignal): Promise<{ ok: true; set: BuildSet } | { ok: false; status: number | 'network' }> {
    if (!BUILD_SET_ID_PATTERN.test(id)) return { ok: false, status: 404 }
    const result = await fetchJson(`${BUILD_SETS_PATH}/${id}`, buildSetBodySchema, signal)
    return result.ok ? { ok: true, set: result.value } : result
}

const civSchema = z.enum(CIV_IDS)

// Typed against the server's interface, so a parsed shape that does not fit it is a type error here; a field the schema checks that the interface lacks is not.
const listResponseSchema: z.ZodType<BuildSetListResponse> = z.object({
    sets: z.array(
        z.object({
            id: z.string(),
            name: z.string(),
            members: z.array(z.object({ id: z.string(), name: z.string().nullable(), civ: civSchema.nullable() })),
            civs: z.array(civSchema),
            updatedAt: z.string(),
        }),
    ),
    nextCursor: z.string().nullable(),
    truncated: z.boolean(),
})

export interface BuildSetListQuery {
    q?: string
    civ?: CivId
    cursor?: string
}

export type BuildSetListResult = { ok: true; response: BuildSetListResponse } | { ok: false; status: number | 'network'; message: string | null }

function errorText(body: unknown): string | null {
    if (typeof body !== 'object' || body === null || !('error' in body) || typeof body.error !== 'string') return null
    return body.error
}

export async function listBuildSets(query: BuildSetListQuery, signal: AbortSignal): Promise<BuildSetListResult> {
    const params = new URLSearchParams()
    if (query.q !== undefined && query.q !== '') params.set('q', query.q)
    if (query.civ !== undefined) params.set('civ', query.civ)
    if (query.cursor !== undefined) params.set('cursor', query.cursor)
    const queryString = params.toString()
    const reply = await getJson(queryString === '' ? BUILD_SETS_PATH : `${BUILD_SETS_PATH}?${queryString}`, signal)
    if (reply.status === null) return { ok: false, status: 'network', message: null }
    const parsed = reply.status === 200 ? listResponseSchema.safeParse(reply.body) : null
    if (parsed?.success) return { ok: true, response: parsed.data }
    return { ok: false, status: reply.status, message: errorText(reply.body) }
}
