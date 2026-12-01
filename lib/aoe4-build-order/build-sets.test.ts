import { describe, expect, it } from 'vitest'
import { BUILD_SET_ID_PATTERN, BUILD_SET_MAX_BYTES, checkBuildSetRequest, newBuildSetId } from './build-sets'
import type { BuildOrderIssue } from './model'
import type { RandomBytes } from './named-builds'
import { SAVED_NAME_MAX_CHARS } from './saved-builds'

const A = 'AbCdEfGhIjKlMnOpQrStUv'
const B = 'Bb3_k9-QaB0Nm3_k9-QaB0'
const C = 'Cc3_k9-QaB0Nm3_k9-QaB0'
const D = 'Dd3_k9-QaB0Nm3_k9-QaB0'

const utf8Bytes = (value: unknown) => new TextEncoder().encode(JSON.stringify(value)).length
const refused = (issue: BuildOrderIssue) => ({ ok: false, status: 400, error: { error: issue.message, issues: [issue] } })

describe('checkBuildSetRequest, 400', () => {
    it.each([
        ['a string body', 'set', { code: 'syntax', message: 'request body: must be a JSON object' }],
        ['an array body', [{ name: 'x', members: [A] }], { code: 'syntax', message: 'request body: must be a JSON object' }],
        ['a missing name', { members: [A] }, { code: 'syntax', message: 'name: must be a string' }],
        ['an empty name', { name: '', members: [A] }, { code: 'out-of-range', message: 'name: must not be empty' }],
        ['a whitespace-only name', { name: ' \t\n ', members: [A] }, { code: 'out-of-range', message: 'name: must not be empty' }],
        [
            'a name over the cap after trimming',
            { name: ` ${'n'.repeat(SAVED_NAME_MAX_CHARS + 1)} `, members: [A] },
            { code: 'out-of-range', message: `name: ${SAVED_NAME_MAX_CHARS + 1} characters, more than ${SAVED_NAME_MAX_CHARS}` },
        ],
        ['members that are not an array', { name: 'x', members: A }, { code: 'syntax', message: 'members: must be an array' }],
        ['0 members', { name: 'x', members: [] }, { code: 'out-of-range', message: 'members: must list at least 1 build' }],
        ['4 members', { name: 'x', members: [A, B, C, D] }, { code: 'out-of-range', message: 'members: must list at most 3 builds' }],
        ['a member that is not an id', { name: 'x', members: [A, 'AbCdEfGhIjK'] }, { code: 'syntax', message: 'members[1]: must be a named-build id of 22 URL-safe characters' }],
        ['a duplicate member', { name: 'x', members: [A, B, A] }, { code: 'invalid', message: 'members: must not list a build twice' }],
        ['an unknown field', { name: 'x', members: [A], revision: 2 }, { code: 'syntax', message: 'request body: unknown field "revision"' }],
    ] as [string, unknown, BuildOrderIssue][])('refuses %s with one issue naming the field', (_label, body, issue) => {
        expect(checkBuildSetRequest(body)).toStrictEqual(refused(issue))
    })
})

describe('checkBuildSetRequest, accepted', () => {
    it.each([
        ['1 member', [A]],
        ['2 members', [A, B]],
        ['3 members', [A, B, C]],
    ])('accepts %s in the order given', (_label, members) => {
        expect(checkBuildSetRequest({ name: 'Set', members })).toStrictEqual({ ok: true, record: { name: 'Set', members }, json: JSON.stringify({ name: 'Set', members }) })
    })

    it('trims the name, and counts a name of exactly the cap after trimming as valid', () => {
        const name = 'n'.repeat(SAVED_NAME_MAX_CHARS)
        const checked = checkBuildSetRequest({ name: `  ${name}\n`, members: [A] })
        expect(checked).toMatchObject({ ok: true, record: { name, members: [A] } })
    })
})

describe('checkBuildSetRequest, 413', () => {
    it.each([
        ['a long name in an otherwise valid body', { name: 'n'.repeat(BUILD_SET_MAX_BYTES), members: [A] }],
        ['an unknown field', { name: 'x', members: [A], extra: 'e'.repeat(BUILD_SET_MAX_BYTES) }],
    ])('answers 413 naming the size for %s, before the schema', (_label, body) => {
        const bytes = utf8Bytes(body)
        expect(checkBuildSetRequest(body)).toStrictEqual({ ok: false, status: 413, error: { error: `build set: ${bytes} bytes, more than ${BUILD_SET_MAX_BYTES}` } })
    })

    it('counts UTF-8 bytes, not characters', () => {
        const body = { name: '€'.repeat(1_400), members: [A] }
        expect(JSON.stringify(body).length).toBeLessThan(BUILD_SET_MAX_BYTES)
        expect(utf8Bytes(body)).toBeGreaterThan(BUILD_SET_MAX_BYTES)
        expect(checkBuildSetRequest(body)).toMatchObject({ ok: false, status: 413 })
    })

    it('answers 413 one byte over the limit and not at the limit', () => {
        const atLimit = { name: 'n'.repeat(BUILD_SET_MAX_BYTES - utf8Bytes({ name: '', members: [A] })), members: [A] }
        const over = { ...atLimit, name: `${atLimit.name}n` }
        expect([utf8Bytes(atLimit), utf8Bytes(over)]).toStrictEqual([BUILD_SET_MAX_BYTES, BUILD_SET_MAX_BYTES + 1])
        expect(checkBuildSetRequest(atLimit)).toMatchObject({ ok: false, status: 400 })
        expect(checkBuildSetRequest(over)).toMatchObject({ ok: false, status: 413 })
    })
})

describe('newBuildSetId', () => {
    it('is 22 base64url characters from the injected random bytes', () => {
        const random: RandomBytes = (count) => Uint8Array.from({ length: count }, (_, index) => index * 17)
        const id = newBuildSetId(random)
        expect(id).toMatch(BUILD_SET_ID_PATTERN)
        expect(id).toBe(newBuildSetId(random))
        expect(newBuildSetId()).not.toBe(newBuildSetId())
    })
})
