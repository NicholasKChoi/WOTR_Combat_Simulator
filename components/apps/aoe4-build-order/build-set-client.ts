import { z } from 'zod'
import {
    BUILD_SET_ID_PATTERN,
    storedBuildSetSchema,
    type BuildSet,
    type BuildSetRequest,
    type CreateBuildSetResponse,
    type UpdateBuildSetResponse,
} from '../../../lib/aoe4-build-order/build-sets'
import { revisionEtag } from '../../../lib/aoe4-build-order/named-builds'
import { fetchJson, sendJson, type JsonReply } from './build-fetch'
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
