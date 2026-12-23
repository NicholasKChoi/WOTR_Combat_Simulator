import { expect } from '@playwright/test'
import { BUILD_SETS_PATH, buildSetUrl, gatedTest, postBuildSet, putBuildSet } from './helpers'
import { examples, expectBody, expectInvalid, expectValid, keys, referencedSchemaNames, responseExamples, schemas, spec } from './openapi-schemas'
import { BUILD_SET_ID_PATTERN } from '../lib/aoe4-build-order/build-sets'
import { LIST_RATE_LIMIT, SAVE_RATE_LIMIT } from '../lib/aoe4-build-order/save-rate-limit'
import snapshot from '../data/aoe4-build-order/aoe4world/english.json'

const test = gatedTest('build-sets-contract')

const WARM_UP_TIMEOUT_MS = 60_000

test.describe.configure({ timeout: 60_000 })

const BY_ID = `${BUILD_SETS_PATH}/{id}`
const list = spec.paths[BUILD_SETS_PATH]?.get
const create = spec.paths[BUILD_SETS_PATH]?.post
const read = spec.paths[BY_ID]?.get
const update = spec.paths[BY_ID]?.put
const remove = spec.paths[BY_ID]?.delete
const OPERATIONS = [list, create, read, update, remove]
const SET_SCHEMAS = ['BuildSetRequest', 'BuildSet', 'CreateBuildSetResponse', 'UpdateBuildSetResponse', 'BuildSetSummary', 'BuildSetListResponse']
const SECRET_FIELDS = ['secretHash', 'editSecret', 'revision', 'dataPatch']

const requestExample = create.requestBody.content['application/json'].examples.twoMembers.value
const unused = 'AAAAAAAAAAAAAAAAAAAAAA'
const wrongSecret = `Bearer ${'w'.repeat(43)}`
const oversized = { name: 'n'.repeat(5_000), members: [requestExample.members[0]] }

async function createdSet(request: Parameters<typeof postBuildSet>[0]) {
  const response = await postBuildSet(request, requestExample)
  expect(response.status(), await response.text()).toBe(201)
  return (await response.json()) as { id: string; editSecret: string }
}

test.beforeAll(async ({ request }) => {
  await postBuildSet(request, requestExample, WARM_UP_TIMEOUT_MS)
  await request.get(buildSetUrl(unused), { timeout: WARM_UP_TIMEOUT_MS })
})

test.describe('spec structure', () => {
  test('has both build-sets paths with their five operations and the id pattern', () => {
    expect(OPERATIONS.map((operation) => operation.operationId)).toEqual(['listBuildSets', 'createBuildSet', 'getBuildSet', 'updateBuildSet', 'deleteBuildSet'])
    expect(keys(spec.paths[BUILD_SETS_PATH])).toEqual(['get', 'post'])
    expect(keys(spec.paths[BY_ID])).toEqual(['delete', 'get', 'parameters', 'put'])
    expect(spec.paths[BY_ID].parameters[0].schema.pattern).toBe(BUILD_SET_ID_PATTERN.source)
  })

  test('each operation declares exactly its statuses', () => {
    const documented: Record<string, string[]> = {
      listBuildSets: ['200', '400', '405', '429', '503'],
      createBuildSet: ['201', '400', '405', '413', '429', '500', '503'],
      getBuildSet: ['200', '404', '405', '500', '503'],
      updateBuildSet: ['200', '400', '401', '403', '404', '405', '412', '413', '428', '429', '500', '503'],
      deleteBuildSet: ['204', '404', '405', '503'],
    }
    for (const operation of OPERATIONS) expect(keys(operation.responses), operation.operationId).toEqual(documented[operation.operationId])
  })

  test('PUT needs the edit secret and If-Match; 401, 429, the 200 of each GET and the collection 405 carry their headers', () => {
    expect(update.security).toEqual([{ editSecret: [] }])
    expect(update.parameters).toContainEqual(expect.objectContaining({ name: 'If-Match', in: 'header', required: true }))
    expect(update.responses['401'].headers['WWW-Authenticate'].schema.const).toBe('Bearer')
    for (const operation of [list, create, update]) expect(operation.responses['429'].headers['Retry-After']).toBeDefined()
    for (const operation of [list, read]) expect(operation.responses['200'].headers['Cache-Control'].schema.const).toBe('no-store')
    for (const operation of [list, create]) expect(operation.responses['405'].headers.Allow.schema.const).toBe('GET, POST')
  })

  test('the list takes q, civ and cursor in the query, none required', () => {
    expect(list.parameters.map((parameter: any) => [parameter.name, parameter.in, parameter.required])).toEqual([
      ['q', 'query', false],
      ['civ', 'query', false],
      ['cursor', 'query', false],
    ])
  })

  test('the POST and PUT prose and 413 descriptions state the byte rule and both framework replies', () => {
    for (const operation of [create, update]) {
      expect(operation.description).toContain('4096')
      expect(operation.description).toContain('Invalid JSON')
      expect(operation.description).toMatch(/16 kb body limit is a 413 with a plain-text body/)
      expect(operation.responses['413'].description).toMatch(/4096 UTF-8 bytes.*16 kb body limit is a 413 with a plain-text body, from the framework, with no schema/)
    }
  })

  test('the six set schemas exist, are referenced and closed, every property has a description, and no list schema has a secret field', () => {
    const referenced = referencedSchemaNames()
    for (const name of SET_SCHEMAS) {
      expect(referenced.has(name), name).toBe(true)
      expect(schemas[name].additionalProperties, name).toBe(false)
      const optional = name === 'BuildSet' ? ['dataPatch'] : []
      expect([...schemas[name].required].sort(), name).toEqual(keys(schemas[name].properties).filter((key) => !optional.includes(key)))
      for (const [key, value] of Object.entries<any>(schemas[name].properties)) expect(value.description, `${name}.${key}`).toBeTruthy()
    }
    expect(keys(schemas.BuildSet.properties)).not.toContain('secretHash')
    const member = schemas.BuildSetSummary.properties.members.items
    expect(member.additionalProperties).toBe(false)
    for (const fields of [keys(schemas.BuildSetSummary.properties), keys(member.properties)]) {
      for (const field of SECRET_FIELDS) expect(fields).not.toContain(field)
    }
    expect(schemas.BuildSet.properties.dataPatch).toEqual({ type: 'string', minLength: 1, maxLength: 32, description: expect.stringMatching(/\S/) })
    expect(keys(schemas.BuildSetRequest.properties)).not.toContain('dataPatch')
  })

  test('every example validates against its schema, including the 500, 503 and production DELETE 405 examples', () => {
    expectValid('BuildSetRequest', requestExample)
    const all = OPERATIONS.flatMap(responseExamples)
    expect(all.length).toBeGreaterThan(30)
    for (const { schema, value } of all) expectValid(schema, value)
    const unreachable = [examples(create, '500').idFailure, examples(read, '500').unreadableSet, examples(update, '503').storageUnavailable, examples(remove, '405').deleteInProduction]
    for (const example of unreachable) expectValid('BuildsError', example.value)
    expect(examples(remove, '405').deleteInProduction.value.error).toBe('method DELETE is not allowed; use GET or PUT')
  })
})

test.describe('real responses against the spec', () => {
  test('201, 200 and 200: create, read and update validate and carry their headers', async ({ request }) => {
    const created = await postBuildSet(request, requestExample)
    expect(created.status(), await created.text()).toBe(201)
    expect(created.headers().etag).toBe('"1"')
    const createdBody = await created.json()
    expectValid('CreateBuildSetResponse', createdBody)
    expectInvalid('CreateBuildSetResponse', { ...createdBody, extra: 1 })

    const got = await request.get(buildSetUrl(createdBody.id), { timeout: 10_000 })
    expect(got.status(), await got.text()).toBe(200)
    expect(got.headers()).toMatchObject({ etag: '"1"', 'cache-control': 'no-store' })
    const set = await got.json()
    expectValid('BuildSet', set)
    expect(set).toMatchObject({ ...requestExample, id: createdBody.id, revision: 1 })
    expect(set.dataPatch).toBe(snapshot.source.patch)

    const headers = { Authorization: `Bearer ${createdBody.editSecret}`, 'If-Match': '"1"' }
    const updated = await putBuildSet(request, createdBody.id, { name: 'Renamed', members: [...requestExample.members].reverse() }, headers)
    expect(updated.status(), await updated.text()).toBe(200)
    expect(updated.headers().etag).toBe('"2"')
    expectValid('UpdateBuildSetResponse', await updated.json())
  })

  test('412 and 403 on a stored set, then 204 and a 404 after the DELETE', async ({ request }) => {
    const { id, editSecret } = await createdSet(request)
    const owner = `Bearer ${editSecret}`
    await expectBody(await putBuildSet(request, id, requestExample, { Authorization: owner, 'If-Match': '"2"' }), 412, examples(update, '412').changed)
    await expectBody(await putBuildSet(request, id, requestExample, { Authorization: wrongSecret, 'If-Match': '"1"' }), 403, examples(update, '403').secretMismatch)
    const deleted = await request.delete(buildSetUrl(id), { timeout: 10_000 })
    expect(deleted.status()).toBe(204)
    await expectBody(await request.get(buildSetUrl(id), { timeout: 10_000 }), 404, examples(read, '404').notFound)
  })

  test('every POST 400 example has a request that reproduces it', async ({ request }) => {
    const [first, second] = requestExample.members
    const bodies: Record<string, unknown> = {
      notAnObject: [],
      nameEmpty: { name: '   ', members: [first] },
      tooManyMembers: { name: 'x', members: [first, second, unused, `${unused.slice(1)}B`] },
      duplicateMember: { name: 'x', members: [first, first] },
      unknownField: { ...requestExample, revision: 2 },
    }
    expect(keys(bodies)).toEqual(keys(examples(create, '400')))
    for (const [name, body] of Object.entries(bodies)) await expectBody(await postBuildSet(request, body), 400, examples(create, '400')[name])
    await expectBody(await putBuildSet(request, unused, [], { Authorization: wrongSecret, 'If-Match': '"1"' }), 400, examples(update, '400').notAnObject)
  })

  test('401 with WWW-Authenticate, then 428, before the body is read', async ({ request }) => {
    const missingSecret = await putBuildSet(request, unused, [], { 'If-Match': '"1"' })
    expect(missingSecret.headers()['www-authenticate']).toBe('Bearer')
    await expectBody(missingSecret, 401, examples(update, '401').secretRequired)
    await expectBody(await putBuildSet(request, unused, [], { Authorization: wrongSecret }), 428, examples(update, '428').revisionRequired)
  })

  test('404 for a malformed id on GET, PUT and DELETE, and for a well-formed id with no set', async ({ request }) => {
    await expectBody(await request.get(buildSetUrl('abc'), { timeout: 10_000 }), 404, examples(read, '404').notFound)
    await expectBody(await putBuildSet(request, 'abc', requestExample, { Authorization: wrongSecret, 'If-Match': '"1"' }), 404, examples(update, '404').notFound)
    await expectBody(await request.delete(buildSetUrl('abc'), { timeout: 10_000 }), 404, examples(remove, '404').notFound)
    await expectBody(await request.get(buildSetUrl(unused), { timeout: 10_000 }), 404, examples(read, '404').notFound)
  })

  test('405 for methods no operation documents, with the Allow of each route', async ({ request }) => {
    const onCollection = await request.delete(BUILD_SETS_PATH, { timeout: 10_000 })
    expect(onCollection.headers().allow).toBe('GET, POST')
    await expectBody(onCollection, 405, examples(create, '405').deleteOnCollection)
    expect(examples(list, '405')).toEqual(examples(create, '405'))
    const onId = await request.post(buildSetUrl(unused), { timeout: 10_000 })
    expect(onId.headers().allow).toBe('GET, PUT, DELETE')
    await expectBody(onId, 405, examples(read, '405').postOnId)
  })

  test('200 for a list, valid against the spec and with no secret field', async ({ request }) => {
    await createdSet(request)
    const response = await request.get(BUILD_SETS_PATH, { timeout: 10_000 })
    const text = await response.text()
    expect(response.status(), text).toBe(200)
    expect(response.headers()['cache-control']).toBe('no-store')
    const body = JSON.parse(text)
    expect(body.sets.length).toBeGreaterThan(0)
    for (const field of SECRET_FIELDS) expect(text).not.toContain(field)
    expectValid('BuildSetListResponse', body)
  })

  test('every list 400 example has a query that reproduces it', async ({ request }) => {
    const queries: Record<string, Record<string, string>> = {
      unknownCiv: { civ: 'french' },
      cursorNotDigits: { cursor: 'next' },
      qTooLong: { q: 'q'.repeat(101) },
    }
    expect(keys(queries)).toEqual(keys(examples(list, '400')))
    for (const [name, params] of Object.entries(queries)) {
      await expectBody(await request.get(BUILD_SETS_PATH, { params, timeout: 10_000 }), 400, examples(list, '400')[name])
    }
  })

  test('429 with Retry-After on a list once the client spent its list limit, while it can still create a set', async ({ request }) => {
    for (let count = 0; count < LIST_RATE_LIMIT.maxLists; count += 1) expect((await request.get(BUILD_SETS_PATH, { timeout: 10_000 })).status()).toBe(200)
    const refused = await request.get(BUILD_SETS_PATH, { timeout: 10_000 })
    expect(refused.headers()['retry-after']).toMatch(/^[0-9]+$/)
    await expectBody(refused, 429, examples(list, '429').tooManyLists)
    await createdSet(request)
  })

  test('413 for a body over 4096 bytes on POST and PUT', async ({ request }) => {
    await expectBody(await postBuildSet(request, oversized), 413, examples(create, '413').setTooLarge)
    await expectBody(await putBuildSet(request, unused, oversized, { Authorization: wrongSecret, 'If-Match': '"1"' }), 413, examples(update, '413').setTooLarge)
  })

  test('a raw body over the 16 kb parser limit gets a 413 whose body is not JSON', async ({ request }) => {
    const raw = JSON.stringify({ name: 'n'.repeat(17_000), members: [unused] })
    const response = await postBuildSet(request, Buffer.from(raw))
    expect(response.status()).toBe(413)
    const text = await response.text()
    expect(() => JSON.parse(text), text).toThrow()
  })

  test('429 with Retry-After on POST and PUT once the client spent its budget', async ({ request }) => {
    const { id, editSecret } = await createdSet(request)
    for (let count = 1; count < SAVE_RATE_LIMIT.maxSaves; count += 1) expect((await postBuildSet(request, requestExample)).status()).toBe(201)
    const refusedPost = await postBuildSet(request, requestExample)
    expect(refusedPost.headers()['retry-after']).toMatch(/^[0-9]+$/)
    await expectBody(refusedPost, 429, examples(create, '429').tooManySaves)
    const refusedPut = await putBuildSet(request, id, requestExample, { Authorization: `Bearer ${editSecret}`, 'If-Match': '"1"' })
    expect(refusedPut.headers()['retry-after']).toMatch(/^[0-9]+$/)
    await expectBody(refusedPut, 429, examples(update, '429').tooManySaves)
  })
})
