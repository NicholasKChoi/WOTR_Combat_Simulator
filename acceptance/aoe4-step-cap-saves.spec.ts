import { test, expect, type APIRequestContext } from '@playwright/test'
import { BUILDS_PATH, NAMED_BUILDS_PATH, WARM_UP_TIMEOUT_MS, buildPath, namedBuildUrl, postBuild, postNamedBuild, putNamedBuild, saveBody, uniqueClient } from './helpers'
import { expectValid, routeBodyLimitBytes } from './openapi-schemas'
import { worstCaseSaveBody } from '../lib/aoe4-build-order/cap-test-helpers'
import { englishCatalog } from '../lib/aoe4-build-order/english-catalog'
import { SAVED_BUILD_MAX_BYTES, SAVED_NAME_MAX_CHARS } from '../lib/aoe4-build-order/saved-builds'
import { SIM_INPUT_BOUNDS } from '../lib/aoe4-build-order/schema'

test.describe.configure({ timeout: 120_000 })

const worstCase = worstCaseSaveBody(englishCatalog())
const small = saveBody('Over the byte cap')
const overCap = Buffer.from(JSON.stringify({ ...small, buildOrder: { ...small.buildOrder, source: '€'.repeat(Math.ceil(SAVED_BUILD_MAX_BYTES / 3)) } }))
const jsonHeaders = (client: string) => ({ 'Content-Type': 'application/json', 'x-forwarded-for': client })

type Send = (request: APIRequestContext, data: Buffer, client: string) => ReturnType<APIRequestContext['post']>

test.describe.serial('the worst-case build through the save routes', () => {
  const client = uniqueClient('step-cap-saves')
  let named = { id: '', editSecret: '' }

  test('POST builds answers 201 for the worst-case build and GET returns it unchanged', async ({ request }) => {
    expect(worstCase.buildOrder.steps).toHaveLength(SIM_INPUT_BOUNDS.steps.max)
    expect(worstCase.buildOrder.name).toHaveLength(SAVED_NAME_MAX_CHARS)
    const response = await postBuild(request, worstCase, client, WARM_UP_TIMEOUT_MS)
    expect(response.status(), (await response.text()).slice(0, 300)).toBe(201)
    const read = await request.get(buildPath((await response.json()).id), { timeout: WARM_UP_TIMEOUT_MS })
    expect(read.status()).toBe(200)
    expect(await read.json()).toMatchObject(worstCase)
  })

  test('POST named-builds answers 201 for the worst-case build and GET returns it unchanged', async ({ request }) => {
    const response = await postNamedBuild(request, worstCase, client, WARM_UP_TIMEOUT_MS)
    expect(response.status(), (await response.text()).slice(0, 300)).toBe(201)
    named = await response.json()
    const read = await request.get(namedBuildUrl(named.id), { timeout: WARM_UP_TIMEOUT_MS })
    expect(read.status()).toBe(200)
    expect(await read.json()).toMatchObject(worstCase)
  })

  const routes: [string, string, Send][] = [
    ['POST builds', 'aoe4-build-order/builds/index.ts', (request, data, from) => request.post(BUILDS_PATH, { data, headers: jsonHeaders(from), timeout: WARM_UP_TIMEOUT_MS })],
    ['POST named-builds', 'aoe4-build-order/named-builds/index.ts', (request, data, from) => request.post(NAMED_BUILDS_PATH, { data, headers: jsonHeaders(from), timeout: WARM_UP_TIMEOUT_MS })],
    [
      'PUT named-builds/{id}',
      'aoe4-build-order/named-builds/[id].ts',
      (request, data, from) => putNamedBuild(request, named.id, data, from, { Authorization: `Bearer ${named.editSecret}`, 'If-Match': '"1"' }, WARM_UP_TIMEOUT_MS),
    ],
  ]
  for (const [label, file, send] of routes) {
    test(`${label} answers a record over the byte cap with a JSON 413 and a body over its limit with a plain-text 413`, async ({ request }) => {
      const limit = routeBodyLimitBytes(file)
      expect(limit).toBeGreaterThan(SAVED_BUILD_MAX_BYTES)
      expect(overCap.length).toBeLessThan(limit)
      const capped = await send(request, overCap, client)
      expect(capped.status()).toBe(413)
      const error = (await capped.json()) as { error: string }
      expectValid('BuildsError', error)
      expect(Number(/^saved build: (\d+) bytes/.exec(error.error)?.[1])).toBeGreaterThan(SAVED_BUILD_MAX_BYTES)
      const overLimit = await send(request, Buffer.from(JSON.stringify({ filler: 'x'.repeat(limit) })), client)
      expect(overLimit.status()).toBe(413)
      const text = await overLimit.text()
      expect(() => JSON.parse(text)).toThrow()
    })
  }
})
