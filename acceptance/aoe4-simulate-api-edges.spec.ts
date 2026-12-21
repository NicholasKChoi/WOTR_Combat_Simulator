import { test, expect } from '@playwright/test'
import { SIMULATE_PATH, buildOrderFrom, postSimulate, postSimulateRaw } from './helpers'
import { schemas } from './openapi-schemas'
import { SIM_INPUT_BOUNDS } from '../lib/aoe4-build-order/schema'

// next dev compiles the route on its first request, which can take longer than a simulation.
const WARM_UP_TIMEOUT_MS = 60_000

test.describe.configure({ timeout: 60_000 })

const START = { villagers: { sheep: 6 }, rally: 'sheep' }
const START_LINE = 'start 6 sheep -> sheep'
const VILLAGERS_TEXT = [START_LINE, 'produce villager from capital-town-center x3'].join('\n')
const RESEARCH_TEXT = [VILLAGERS_TEXT, 'research textiles'].join('\n')
const RESEARCH_ORDER = {
  civ: 'english',
  name: 'Research',
  start: START,
  steps: [
    { action: 'produce', producer: 'capital-town-center', unit: 'villager', count: 3 },
    { action: 'research', tech: 'textiles' },
  ],
}

test.beforeAll(async ({ request }) => {
  await postSimulate(request, { buildOrder: buildOrderFrom(START_LINE) }, WARM_UP_TIMEOUT_MS)
})

async function okBody(request: Parameters<typeof postSimulate>[0], body: unknown) {
  const response = await postSimulate(request, body)
  expect(response.status(), await response.text()).toBe(200)
  return response.json()
}

async function rejected(request: Parameters<typeof postSimulate>[0], body: unknown) {
  const response = await postSimulate(request, body)
  expect(response.status(), await response.text()).toBe(400)
  const json = await response.json()
  expect(json.error).toBe(json.issues[0].message)
  return json as { error: string; issues: { code: string; message: string; step?: number; line?: number }[]; omittedIssues?: number }
}

const issuesOf = async (request: Parameters<typeof postSimulate>[0], body: unknown) => (await rejected(request, body)).issues

test.describe('result shape', () => {
  test('a villager-only order returns every result field, aligned to the times axis', async ({ request }) => {
    const order = buildOrderFrom(VILLAGERS_TEXT)
    // A larger count could hit the population cap before the horizon.
    expect(order.steps).toEqual([expect.objectContaining({ unit: 'villager', count: 3 })])
    const response = await postSimulate(request, { buildOrder: order })
    expect(response.status()).toBe(200)
    expect(response.headers()['content-type']).toContain('application/json')
    const body = await response.json()
    expect(Object.keys(body).sort()).toEqual(Object.keys(schemas.SimulationResult.properties).sort())
    expect(body.times[0]).toBe(0)
    expect(body.times[body.times.length - 1]).toBe(body.durationSeconds)
    expect(body.times).toHaveLength(body.durationSeconds / body.sampleSeconds + 1)
    expect(body.unitsProduced.length).toBeGreaterThan(0)
    for (const series of body.unitsProduced) expect(series.counts).toHaveLength(body.times.length)
    for (const series of Object.values(body.gatherRates) as number[][]) expect(series).toHaveLength(body.times.length)
    const villagers = body.unitsProduced.find((s: { baseId: string }) => s.baseId === 'villager')
    expect(villagers, 'a villager series').toBeDefined()
    // The default villager order keeps producing after the step, so the end may exceed the step count.
    expect(villagers.counts.at(-1)).toBeGreaterThanOrEqual(3)
    villagers.counts.forEach((count: number, i: number) => expect(count, `villagers at ${body.times[i]} s`).toBeGreaterThanOrEqual(villagers.counts[i - 1] ?? 0))
    expect(body.steps).toEqual([expect.objectContaining({ step: 0, status: 'completed' })])
  })

  test('a research step returns a timing for each step and a note for an unmodelled effect', async ({ request }) => {
    const body = await okBody(request, { buildOrder: buildOrderFrom(RESEARCH_TEXT) })
    expect(body.steps).toHaveLength(2)
    expect(body.steps.map((s: { step: number }) => s.step)).toEqual([0, 1])
    expect(body.notes).toEqual([expect.objectContaining({ code: 'tech-effect-ignored', step: 1, tech: 'textiles' })])
  })

  test('the research order gives the same result as paste and as JSON, and is stable across repeats', async ({ request }) => {
    const [fromText, fromJson, again] = [
      await okBody(request, { buildOrder: buildOrderFrom(RESEARCH_TEXT) }),
      await okBody(request, { buildOrder: RESEARCH_ORDER }),
      await okBody(request, { buildOrder: buildOrderFrom(RESEARCH_TEXT) }),
    ]
    expect(fromJson.steps).toEqual(fromText.steps)
    expect(fromJson.unitsProduced).toEqual(fromText.unitsProduced)
    expect(fromJson.times).toEqual(fromText.times)
    expect(fromJson.notes).toEqual(fromText.notes)
    expect(again).toEqual(fromText)
  })
})

test.describe('inputs', () => {
  test('null inputs behave as absent inputs', async ({ request }) => {
    expect(await okBody(request, { buildOrder: buildOrderFrom(VILLAGERS_TEXT), inputs: null })).toEqual(await okBody(request, { buildOrder: buildOrderFrom(VILLAGERS_TEXT) }))
  })

  test('a non-object inputs is one syntax issue', async ({ request }) => {
    const issues = await issuesOf(request, { buildOrder: buildOrderFrom(VILLAGERS_TEXT), inputs: 'x' })
    expect(issues).toEqual([expect.objectContaining({ code: 'syntax' })])
    expect(issues[0].message).toContain('inputs')
  })

  test('a trip override changes the gather rates the engine reports', async ({ request }) => {
    const base = await okBody(request, { buildOrder: buildOrderFrom(VILLAGERS_TEXT) })
    const near = await okBody(request, { buildOrder: buildOrderFrom(VILLAGERS_TEXT), inputs: { trips: { sheep: { walkSecondsTownCenter: 30 } } } })
    expect(near.gatherRates).not.toEqual(base.gatherRates)
  })

  test('a trips key that is not a gather node is unknown-id', async ({ request }) => {
    const issues = await issuesOf(request, { buildOrder: buildOrderFrom(VILLAGERS_TEXT), inputs: { trips: { bogus: {} } } })
    expect(issues[0].code).toBe('unknown-id')
    expect(issues[0].message).toContain('inputs.trips.bogus')
  })

  test('durationSeconds 60 and 3600 are accepted and 3601 is out of range', async ({ request }) => {
    expect((await okBody(request, { buildOrder: buildOrderFrom(START_LINE), inputs: { durationSeconds: 60 } })).times.at(-1)).toBe(60)
    expect((await okBody(request, { buildOrder: buildOrderFrom(START_LINE), inputs: { durationSeconds: 3600 } })).times.at(-1)).toBe(3600)
    expect((await issuesOf(request, { buildOrder: buildOrderFrom(START_LINE), inputs: { durationSeconds: 3601 } }))[0].code).toBe('out-of-range')
  })

  test('a fractional or string durationSeconds is rejected', async ({ request }) => {
    expect((await issuesOf(request, { buildOrder: buildOrderFrom(START_LINE), inputs: { durationSeconds: 60.5 } }))[0].code).toBe('out-of-range')
    expect((await issuesOf(request, { buildOrder: buildOrderFrom(START_LINE), inputs: { durationSeconds: '60' } }))[0].code).toBe('syntax')
  })

  test('unknown input and body properties are ignored', async ({ request }) => {
    const plain = await okBody(request, { buildOrder: buildOrderFrom(START_LINE) })
    expect(await okBody(request, { buildOrder: buildOrderFrom(START_LINE), extra: 1, inputs: { sampleSeconds: 7, zzz: true } })).toEqual(plain)
  })
})

test.describe('request shape', () => {
  for (const [label, body] of [
    ['an empty object', {}],
    ['text null alone', { text: null }],
    ['buildOrder null alone', { buildOrder: null }],
    ['a numeric text', { text: 5 }],
    ['an array buildOrder', { buildOrder: [] }],
  ] as const) {
    test(`syntax: ${label} is rejected with a single syntax issue`, async ({ request }) => {
      const issues = await issuesOf(request, body)
      expect(issues).toHaveLength(1)
      expect(issues[0].code).toBe('syntax')
      expect(issues[0].line).toBeUndefined()
    })
  }

  test('text null alone gives the removed-text issue, not a missing buildOrder', async ({ request }) => {
    const issues = await issuesOf(request, { text: null })
    expect(issues).toHaveLength(1)
    expect(issues[0].message).toBe('request: text is no longer accepted; convert the paste to buildOrder and send that')
  })

  test('a text key beside a broken buildOrder gives only the removed-text issue and the buildOrder is not checked', async ({ request }) => {
    const brokenOrder = { civ: 'french', name: 'Broken', start: { rally: 'nowhere' }, steps: [{ action: 'produce', producer: 'house', unit: 'villager' }] }
    const issues = await issuesOf(request, { text: 'start 6 sheep -> sheep', buildOrder: brokenOrder })
    expect(issues).toEqual([{ code: 'syntax', message: 'request: text is no longer accepted; convert the paste to buildOrder and send that' }])
  })

  test('the empty body issue is request: missing buildOrder', async ({ request }) => {
    const issues = await issuesOf(request, {})
    expect(issues).toHaveLength(1)
    expect(issues[0].message).toBe('request: missing buildOrder')
  })

  test('a civ that is not supported is unknown-id', async ({ request }) => {
    const issues = await issuesOf(request, { buildOrder: { ...RESEARCH_ORDER, civ: 'french' } })
    expect(issues[0].code).toBe('unknown-id')
    expect(issues[0].message).toContain('french')
  })

  test('an inherited object name as the civ is unknown-id', async ({ request }) => {
    const issues = await issuesOf(request, { buildOrder: { ...RESEARCH_ORDER, civ: 'constructor' } })
    expect(issues[0]).toEqual({ code: 'unknown-id', message: 'civ: unknown civ "constructor"' })
  })

  test('a JSON order with exactly the step cap of steps is accepted', async ({ request }) => {
    const steps = Array.from({ length: SIM_INPUT_BOUNDS.steps.max }, () => ({ action: 'rally', producer: 'capital-town-center', to: 'wood' }))
    const body = await okBody(request, { buildOrder: { ...RESEARCH_ORDER, steps } })
    expect(body.steps).toHaveLength(SIM_INPUT_BOUNDS.steps.max)
  })

  test('a non-JSON content type is a one-issue syntax rejection, not a server error', async ({ request }) => {
    const response = await request.post(SIMULATE_PATH, { data: Buffer.from(START_LINE), headers: { 'Content-Type': 'text/plain' } })
    expect(response.status()).toBe(400)
    const json = await response.json()
    expect(json.issues).toEqual([expect.objectContaining({ code: 'syntax' })])
    expect(json.issues).toHaveLength(1)
  })

  test('a body of a bare string is one syntax issue with no inputs issue', async ({ request }) => {
    const response = await postSimulateRaw(request, '"x"')
    expect(response.status()).toBe(400)
    expect((await response.json()).issues).toHaveLength(1)
  })
})

test.describe('framework responses', () => {
  test('PATCH is 405 with Allow: POST and the method in the message', async ({ request }) => {
    const response = await request.patch(SIMULATE_PATH, { data: {} })
    expect(response.status()).toBe(405)
    expect(response.headers()['allow']).toBe('POST')
    expect(await response.json()).toEqual({ error: 'method PATCH is not allowed; use POST' })
  })

  test('a truncated JSON body is the plain-text 400, not a SimulateError', async ({ request }) => {
    const response = await postSimulateRaw(request, '{"text": "start 6 sheep')
    expect(response.status()).toBe(400)
    expect(response.headers()['content-type'] ?? '').not.toContain('application/json')
    expect(await response.text()).toContain('Invalid JSON')
  })

  test('a body under 1 MB with an oversized text is rejected by the handler, not the 413', async ({ request }) => {
    const response = await postSimulate(request, { text: 'x'.repeat(900_000) })
    expect(response.status()).toBe(400)
    const json = await response.json()
    expect(json.issues).toEqual([{ code: 'syntax', message: 'request: text is no longer accepted; convert the paste to buildOrder and send that' }])
  })
})

test.describe('issue cap', () => {
  const badSteps = (count: number) =>
    Array.from({ length: count }, (_, i) => ({ action: 'produce', producer: 'capital-town-center', unit: `no-such-unit-${i}` }))
  const order = (steps: unknown[]) => ({ civ: 'english', name: 'Test', start: START, steps })
  const unknownBuildings = (count: number) =>
    Object.fromEntries(Array.from({ length: count }, (_, i) => [`no-such-building-${i + 1}`, 1]))

  for (const count of [99, 100]) {
    test(`${count} issues are all listed with no omittedIssues key`, async ({ request }) => {
      const json = await rejected(request, { buildOrder: order(badSteps(count)) })
      expect(json.issues).toHaveLength(count)
      expect('omittedIssues' in json).toBe(false)
    })
  }

  for (const [count, omitted] of [[101, 1], [200, 100]]) {
    test(`${count} issues return the first 100 and omittedIssues ${omitted}`, async ({ request }) => {
      const json = await rejected(request, { buildOrder: order(badSteps(count)) })
      expect(json.issues).toHaveLength(100)
      expect(json.omittedIssues).toBe(omitted)
      expect(json.issues.map((i) => i.step)).toEqual(Array.from({ length: 100 }, (_, i) => i))
    })
  }

  test('the cap applies after order issues and inputs issues are combined, order first', async ({ request }) => {
    const json = await rejected(request, { buildOrder: order(badSteps(60)), inputs: { influenceCoverage: unknownBuildings(60) } })
    expect(json.issues).toHaveLength(100)
    expect(json.omittedIssues).toBe(20)
    expect(json.issues.slice(0, 60).map((i) => i.step)).toEqual(Array.from({ length: 60 }, (_, i) => i))
    expect(json.issues.slice(60).map((i) => i.message)).toEqual(
      Array.from({ length: 40 }, (_, i) => `inputs.influenceCoverage.no-such-building-${i + 1}: unknown building "no-such-building-${i + 1}"`),
    )
  })

  test('a capped body is the same on repeat', async ({ request }) => {
    const body = { buildOrder: order(badSteps(101)) }
    expect(await rejected(request, body)).toEqual(await rejected(request, body))
  })
})
