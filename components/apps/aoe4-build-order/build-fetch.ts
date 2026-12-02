import type { z } from 'zod'

export type LoadJsonResult<T> = { status: 'ok'; value: T } | { status: 'not-found' } | { status: 'failed' }

export interface JsonReply {
    status: number | null
    retryAfter: string | null
    body: unknown
}

export type FetchJsonResult<T> = { ok: true; value: T } | { ok: false; status: number | 'network' }

export async function fetchJson<T>(path: string, schema: z.ZodType<T>, signal?: AbortSignal): Promise<FetchJsonResult<T>> {
    let response: Response
    try {
        response = await fetch(path, { headers: { Accept: 'application/json' }, signal })
    } catch {
        return { ok: false, status: 'network' }
    }
    if (response.status !== 200) return { ok: false, status: response.status }
    let body: unknown
    try {
        body = await response.json()
    } catch {
        return { ok: false, status: 200 }
    }
    const parsed = schema.safeParse(body)
    return parsed.success ? { ok: true, value: parsed.data } : { ok: false, status: 200 }
}

export async function loadJson<T>(path: string, schema: z.ZodType<T>, signal: AbortSignal): Promise<LoadJsonResult<T>> {
    const result = await fetchJson(path, schema, signal)
    if (result.ok) return { status: 'ok', value: result.value }
    return result.status === 404 ? { status: 'not-found' } : { status: 'failed' }
}

export async function sendJson(
    path: string,
    init: { method: 'POST' | 'PUT' | 'PATCH'; headers?: Record<string, string>; body: unknown },
    signal?: AbortSignal,
): Promise<JsonReply> {
    let response: Response
    try {
        response = await fetch(path, {
            method: init.method,
            headers: { 'Content-Type': 'application/json', Accept: 'application/json', ...init.headers },
            body: JSON.stringify(init.body),
            signal,
        })
    } catch {
        return { status: null, retryAfter: null, body: undefined }
    }
    let body: unknown
    try {
        body = await response.json()
    } catch {
        body = undefined
    }
    return { status: response.status, retryAfter: response.headers.get('Retry-After'), body }
}
