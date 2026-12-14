import { readFileSync } from 'fs'
import { join } from 'path'
import { expect } from '@playwright/test'
import { buildSetUrl, gatedTest, postBuildSet, postNamedBuild, putBuildSet, saveBody } from './helpers'
import { editSecretHash } from '../lib/aoe4-build-order/named-builds'
import { SAVE_RATE_LIMIT } from '../lib/aoe4-build-order/save-rate-limit'
import snapshot from '../data/aoe4-build-order/aoe4world/english.json'

const test = gatedTest('build-sets-behavior')

const WARM_UP_TIMEOUT_MS = 60_000
const LOCAL_BUILDS_DIR = join(__dirname, '..', 'test-results', 'builds-local')
const MAX_BYTES = 4_096
const RACERS = 8

test.describe.configure({ timeout: 90_000 })

const A = 'AAAAAAAAAAAAAAAAAAAAAA'
const B = 'BBBBBBBBBBBBBBBBBBBBBB'
const C = 'CCCCCCCCCCCCCCCCCCCCCC'
const UNUSED = 'ZZZZZZZZZZZZZZZZZZZZZZ'
const wrongSecret = `Bearer ${'w'.repeat(43)}`

type Created = { id: string; path: string; editSecret: string; revision: number; updatedAt: string }
type Request = Parameters<typeof postBuildSet>[0]

const storedFile = (id: string) => join(LOCAL_BUILDS_DIR, 'development', 'build-sets', `${id}.json`)
const stored = (id: string) => JSON.parse(readFileSync(storedFile(id), 'utf8'))

async function createSet(request: Request, body: unknown = { name: 'Set', members: [A] }): Promise<Created> {
  const response = await postBuildSet(request, body)
  expect(response.status(), await response.text()).toBe(201)
  return response.json()
}

const owner = (set: Created, revision: number) => ({ Authorization: `Bearer ${set.editSecret}`, 'If-Match': `"${revision}"` })
const pause = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms))

test.beforeAll(async ({ request }) => {
  await postBuildSet(request, { name: 'warm', members: [A] }, WARM_UP_TIMEOUT_MS)
})

test.describe('POST', () => {
  for (const members of [[A], [A, B], [A, B, C]]) {
    test(`${members.length} unstored members create a set with an id, page path and secret, stored under build-sets/ holding only the secret hash`, async ({ request }) => {
      const created = await createSet(request, { name: 'Counts', members })
      expect(created.id).toMatch(/^[A-Za-z0-9_-]{22}$/)
      expect(created.path).toBe(`/apps/aoe4-build-order?s=${created.id}`)
      expect(created.revision).toBe(1)
      expect(created.editSecret).toMatch(/^[A-Za-z0-9_-]{43}$/)

      const record = stored(created.id)
      expect(record).toMatchObject({ name: 'Counts', members, revision: 1 })
      expect(record.secretHash).toBe(await editSecretHash(created.editSecret))
      expect(JSON.stringify(record)).not.toContain(created.editSecret)
    })
  }

  test('a name is stored trimmed and members keep the order given', async ({ request }) => {
    const created = await createSet(request, { name: '   Padded name  ', members: [C, A, B] })
    expect(stored(created.id)).toMatchObject({ name: 'Padded name', members: [C, A, B] })
  })

  test('a name of 100 characters after trimming is accepted and 101 is a 400 naming the name', async ({ request }) => {
    await createSet(request, { name: ` ${'n'.repeat(100)} `, members: [A] })
    const refused = await postBuildSet(request, { name: 'n'.repeat(101), members: [A] })
    expect(refused.status()).toBe(400)
    expect(JSON.stringify(await refused.json())).toContain('name')
  })

  test('a fourth member and a member that is not an id are 400s naming members', async ({ request }) => {
    for (const members of [[A, B, C, UNUSED], [A, 'short'], []]) {
      const refused = await postBuildSet(request, { name: 'x', members })
      expect(refused.status(), JSON.stringify(members)).toBe(400)
      expect(JSON.stringify(await refused.json()), JSON.stringify(members)).toContain('members')
    }
  })

  test('a body over 4096 UTF-8 bytes is a 413 by bytes, before the schema, and 4096 bytes or fewer is not', async ({ request }) => {
    const base = { name: '', members: [A] }
    const multiByte = { ...base, name: 'é'.repeat(2_100) }
    expect(JSON.stringify(multiByte).length).toBeLessThan(MAX_BYTES)
    expect(Buffer.byteLength(JSON.stringify(multiByte))).toBeGreaterThan(MAX_BYTES)
    expect((await postBuildSet(request, multiByte)).status()).toBe(413)

    const unknownField = { ...base, name: 'x', extra: 'y'.repeat(MAX_BYTES) }
    expect((await postBuildSet(request, unknownField)).status()).toBe(413)

    const atLimit = { ...base, name: 'n'.repeat(MAX_BYTES - Buffer.byteLength(JSON.stringify(base))) }
    expect(Buffer.byteLength(JSON.stringify(atLimit))).toBe(MAX_BYTES)
    expect((await postBuildSet(request, atLimit)).status()).toBe(400)

    const pastLimit = { ...base, name: `${atLimit.name}n` }
    expect(Buffer.byteLength(JSON.stringify(pastLimit))).toBe(MAX_BYTES + 1)
    expect((await postBuildSet(request, pastLimit)).status()).toBe(413)
  })

})

test.describe('GET', () => {
  test('returns the stored fields, game patch and id with no secret hash, and an unknown or malformed id is the same 404', async ({ request }) => {
    const created = await createSet(request, { name: 'Readable', members: [A, B] })
    const response = await request.get(buildSetUrl(created.id), { timeout: 10_000 })
    expect(response.status()).toBe(200)
    const body = await response.json()
    expect(Object.keys(body).sort()).toEqual(['createdAt', 'dataPatch', 'id', 'members', 'name', 'revision', 'updatedAt', 'version'])
    expect(body).toMatchObject({ id: created.id, name: 'Readable', members: [A, B], revision: 1, dataPatch: snapshot.source.patch })
    expect(await response.text()).not.toContain('secretHash')

    const unknown = await request.get(buildSetUrl(UNUSED), { timeout: 10_000 })
    const malformed = await request.get(buildSetUrl('nope'), { timeout: 10_000 })
    expect(unknown.status()).toBe(404)
    expect(await malformed.json()).toEqual(await unknown.json())
    expect(malformed.status()).toBe(404)
  })
})

test.describe('PUT', () => {
  test('replaces the whole name and members, bumps the revision, keeps createdAt and the secret hash, and a GET shows it', async ({ request }) => {
    const created = await createSet(request, { name: 'Before', members: [A, B, C] })
    const before = stored(created.id)
    await pause(20)

    const response = await putBuildSet(request, created.id, { name: 'After', members: [B] }, owner(created, 1))
    expect(response.status()).toBe(200)
    expect(response.headers().etag).toBe('"2"')
    const body = await response.json()
    expect(body).toMatchObject({ id: created.id, path: created.path, revision: 2 })
    expect(Object.keys(body).sort()).toEqual(['id', 'path', 'revision', 'updatedAt'])
    expect(Date.parse(body.updatedAt)).toBeGreaterThan(Date.parse(before.updatedAt))

    const after = stored(created.id)
    expect(after).toMatchObject({ name: 'After', members: [B], revision: 2, createdAt: before.createdAt, secretHash: before.secretHash })
    const read = await (await request.get(buildSetUrl(created.id), { timeout: 10_000 })).json()
    expect(read).toMatchObject({ name: 'After', members: [B], revision: 2, createdAt: before.createdAt })
  })

  test('a PUT of an unchanged name and members still writes the next revision', async ({ request }) => {
    const created = await createSet(request, { name: 'Same', members: [A, B] })
    const response = await putBuildSet(request, created.id, { name: 'Same', members: [A, B] }, owner(created, 1))
    expect(response.status()).toBe(200)
    expect((await response.json()).revision).toBe(2)
    expect(stored(created.id).revision).toBe(2)
  })

  test('PUTs that all read the same revision: exactly one wins, the rest are 412, and the stored set is the winner', async ({ request }) => {
    const created = await createSet(request, { name: 'Race', members: [A] })
    const bodies = Array.from({ length: RACERS }, (_, index) => ({ name: `Racer ${index}`, members: [B] }))
    const replies = await Promise.all(bodies.map((body) => putBuildSet(request, created.id, body, owner(created, 1))))
    const statuses = replies.map((reply) => reply.status()).sort()
    expect(statuses).toEqual([200, ...Array<number>(RACERS - 1).fill(412)])
    const winner = bodies[replies.findIndex((reply) => reply.status() === 200)]
    expect(stored(created.id)).toMatchObject({ ...winner, revision: 2 })
  })

  test('a PUT with a duplicate member is a 400', async ({ request }) => {
    const created = await createSet(request, { name: 'Keep', members: [A] })
    const response = await putBuildSet(request, created.id, { name: 'Keep', members: [A, A] }, owner(created, 1))
    expect(response.status()).toBe(400)
  })
})

test.describe('DELETE', () => {
  test('removes the set, answers 204 again for an absent well-formed id, and 404 for a malformed one', async ({ request }) => {
    const created = await createSet(request)
    expect((await request.delete(buildSetUrl(created.id), { timeout: 10_000 })).status()).toBe(204)
    expect((await request.get(buildSetUrl(created.id), { timeout: 10_000 })).status()).toBe(404)
    expect((await request.delete(buildSetUrl(created.id), { timeout: 10_000 })).status()).toBe(204)
    expect((await request.delete(buildSetUrl('nope'), { timeout: 10_000 })).status()).toBe(404)
  })
})

test.describe('write budget', () => {
  test('set writes share the budget with named-build writes', async ({ request, client }) => {
    for (let write = 0; write < SAVE_RATE_LIMIT.maxSaves - 1; write += 1) {
      const response = await postNamedBuild(request, saveBody(`Shared ${client} ${write}`), client)
      expect(response.status(), await response.text()).toBe(201)
    }
    await createSet(request)
    const refused = await postBuildSet(request, { name: 'Over', members: [A] })
    expect(refused.status()).toBe(429)
    expect(refused.headers()['retry-after']).toMatch(/^[0-9]+$/)
  })

  test('invalid set bodies and DELETEs spend no slot', async ({ request }) => {
    for (let write = 0; write < SAVE_RATE_LIMIT.maxSaves + 5; write += 1) expect((await postBuildSet(request, { name: '', members: [] })).status()).toBe(400)
    for (let write = 0; write < SAVE_RATE_LIMIT.maxSaves - 1; write += 1) await createSet(request)
    for (let write = 0; write < 5; write += 1) expect((await request.delete(buildSetUrl(UNUSED), { timeout: 10_000 })).status()).toBe(204)
    await createSet(request)
    expect((await postBuildSet(request, { name: 'Over', members: [A] })).status()).toBe(429)
  })

  const failures: [string, (set: Created, request: Request) => ReturnType<typeof putBuildSet>, number][] = [
    ['unknown id (404)', (_set, request) => putBuildSet(request, UNUSED, { name: 'x', members: [A] }, { Authorization: wrongSecret, 'If-Match': '"1"' }), 404],
    ['wrong secret (403)', (set, request) => putBuildSet(request, set.id, { name: 'x', members: [A] }, { Authorization: wrongSecret, 'If-Match': '"1"' }), 403],
    ['stale revision (412)', (set, request) => putBuildSet(request, set.id, { name: 'x', members: [A] }, owner(set, 9)), 412],
  ]
  for (const [label, attempt, status] of failures) {
    test(`a PUT refused for ${label} costs a slot`, async ({ request }) => {
      const set = await createSet(request)
      for (let write = 1; write < SAVE_RATE_LIMIT.maxSaves; write += 1) expect((await attempt(set, request)).status()).toBe(status)
      expect((await postBuildSet(request, { name: 'Over', members: [A] })).status()).toBe(429)
    })
  }

  const unslotted: [string, Record<string, string>, number][] = [
    ['a missing secret (401)', { 'If-Match': '"1"' }, 401],
    ['a missing If-Match (428)', { Authorization: wrongSecret }, 428],
  ]
  for (const [label, headers, status] of unslotted) {
    test(`a PUT refused for ${label} spends no slot`, async ({ request }) => {
      const set = await createSet(request)
      for (let write = 0; write < SAVE_RATE_LIMIT.maxSaves; write += 1) expect((await putBuildSet(request, set.id, { name: 'x', members: [A] }, headers)).status()).toBe(status)
      expect((await postBuildSet(request, { name: 'Fine', members: [A] })).status()).toBe(201)
    })
  }
})
