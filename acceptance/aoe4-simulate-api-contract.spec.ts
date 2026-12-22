import { test, expect, type APIRequestContext } from '@playwright/test'
import { SIMULATE_PATH, postSimulate, postSimulateRaw } from './helpers'
import { expectInvalid, expectValid, schemas, spec } from './openapi-schemas'
import { SIM_INPUT_BOUNDS } from '../lib/aoe4-build-order/schema'
import { CIV_IDS, FINITE_GATHER_NODES, FINITE_NODE_REFS, NODE_REFS, SEVERITIES } from '../lib/aoe4-build-order/model'
import type { SimInputOverrides, SimulateError, SimulateRequest, TripInputOverrides } from '../lib/aoe4-build-order/api'
import type {
  BuildOrder,
  BuildOrderIssue,
  BuildOrderNote,
  BuildStart,
  BuildingSeries,
  ChartMarker,
  NodeDepletion,
  SimWarning,
  SimulationResult,
  SpendCategory,
  StepTiming,
  StepWait,
  StepWaitDetail,
  StepWaitEntry,
  UnitSeries,
} from '../lib/aoe4-build-order/model'

// next dev compiles the route on its first request, which can take longer than a simulation.
const WARM_UP_TIMEOUT_MS = 60_000

test.describe.configure({ timeout: 60_000 })

const operation = spec.paths[SIMULATE_PATH].post
const requestExamples = operation.requestBody.content['application/json'].examples
const okExamples = operation.responses['200'].content['application/json'].examples
const errorExamples = operation.responses['400'].content['application/json'].examples

function keys(value: object) {
  return Object.keys(value).sort()
}

type Schema = { type?: string; properties?: Record<string, Schema>; required?: string[]; additionalProperties?: unknown; oneOf?: Schema[]; description?: string }

function objectVariants(schema: Schema): Schema[] {
  return schema.oneOf ? schema.oneOf.flatMap(objectVariants) : schema.properties ? [schema] : []
}

const REQUEST_SCHEMAS = ['SimulateRequest', 'BuildOrder', 'BuildStart', 'BuildStep', 'Trigger', 'SimInputOverrides', 'TripInputOverrides']
const RESPONSE_SCHEMAS = ['SimulateError', 'SimulationResult', 'UnitSeries', 'BuildingSeries', 'StepTiming', 'BuildOrderIssue', 'BuildOrderNote', 'NodeDepletion', 'ChartMarker', 'StepWaitEntry']
const SHARED_SCHEMAS = ['GatherNodeId', 'ResourceKind', 'SpendCategory', 'CivId', 'FiniteGatherNodeId', 'DepositRef', 'NodeRef', 'FiniteNodeRef', 'Severity', 'StepWait', 'SimWarning', 'StepWaitDetail', 'ChartMarkerKind']

const PRODUCE = { action: 'produce', producer: 'capital-town-center', unit: 'villager' }
const START = { villagers: { sheep: 6 }, rally: 'sheep' }

function buildOrderBody(steps: unknown[]) {
  return { buildOrder: { civ: 'english', name: 'Contract', start: START, steps } }
}

async function expect200(request: APIRequestContext, body: unknown) {
  const response = await postSimulate(request, body)
  expect(response.status(), await response.text()).toBe(200)
  const json = await response.json()
  expectValid('SimulationResult', json)
  return json
}

async function expect400(request: APIRequestContext, body: unknown) {
  const response = await postSimulate(request, body)
  expect(response.status(), await response.text()).toBe(400)
  const json = await response.json()
  expectValid('SimulateError', json)
  return json
}

test.beforeAll(async ({ request }) => {
  await postSimulate(request, requestExamples.buildOrder.value, WARM_UP_TIMEOUT_MS)
})

test.describe('spec structure', () => {
  test('declares simulateBuildOrder with exactly 200, 400 and 405 responses', () => {
    expect(operation.operationId).toBe('simulateBuildOrder')
    expect(keys(operation.responses)).toEqual(['200', '400', '405'])
    expect(operation.responses['405'].headers.Allow.schema).toEqual({ type: 'string', const: 'POST' })
  })

  test('the AoE4 schemas are named after the TypeScript types, with no schema for the alias or the resolved inputs', () => {
    for (const name of [...REQUEST_SCHEMAS, ...RESPONSE_SCHEMAS, ...SHARED_SCHEMAS]) {
      expect(schemas, name).toHaveProperty(name)
    }
    for (const name of ['SimulateResponse', 'SimInputs', 'TripInputs']) {
      expect(schemas, name).not.toHaveProperty(name)
    }
  })

  test('request-side schemas allow unknown properties', () => {
    for (const name of REQUEST_SCHEMAS) {
      for (const variant of objectVariants(schemas[name])) {
        expect(variant.additionalProperties, name).not.toBe(false)
      }
    }
  })

  test('response-side schemas are closed and require every property the type does not mark optional', () => {
    const optional: Record<string, string[]> = { BuildOrderIssue: ['line', 'step', 'suggestion'], SimulateError: ['omittedIssues'], ChartMarker: ['unit'] }
    for (const name of RESPONSE_SCHEMAS) {
      const schema = schemas[name]
      expect(schema.additionalProperties, name).toBe(false)
      const expected = keys(schema.properties).filter((k) => !(optional[name] ?? []).includes(k))
      expect([...schema.required].sort(), name).toEqual(expected)
    }
  })

  test('every SimWarning variant is closed, requires every property and is tagged by a code const', () => {
    const variants: Schema[] = schemas.SimWarning.oneOf
    expect(variants.map((v) => (v.properties!.code as { const?: string }).const)).toEqual(['node-depleted', 'idle-arrival', 'farm-idle', 'step-stuck', 'step-skipped'])
    for (const variant of variants) {
      expect(variant.additionalProperties).toBe(false)
      expect([...variant.required!].sort()).toEqual(keys(variant.properties!))
    }
  })

  test('every StepWaitDetail variant is closed, requires every property and is tagged by a kind const', () => {
    const variants: Schema[] = schemas.StepWaitDetail.oneOf
    expect(variants.map((v) => (v.properties!.kind as { const?: string }).const)).toEqual(['age', 'building', 'building-busy', 'research', 'villagers', 'population', 'resources'])
    for (const variant of variants) {
      expect(variant.additionalProperties).toBe(false)
      expect([...variant.required!].sort()).toEqual(keys(variant.properties!))
    }
  })

  test('every AoE4 schema property and every oneOf variant has a description', () => {
    for (const name of [...REQUEST_SCHEMAS, ...RESPONSE_SCHEMAS, 'SimWarning', 'StepWaitDetail']) {
      for (const variant of objectVariants(schemas[name])) {
        for (const [property, value] of Object.entries(variant.properties ?? {})) {
          expect(value.description, `${name}.${property}`).toBeTruthy()
        }
      }
      for (const variant of schemas[name].oneOf ?? []) {
        expect(variant.description, `${name} variant`).toBeTruthy()
      }
    }
  })

  test('the operation prose states the issues ordering, the issue location rules and both framework responses', () => {
    const prose = operation.description
    expect(prose).toMatch(/order-stage issues first, then inputs issues/)
    expect(prose).toMatch(/not a JSON object.*one syntax issue/)
    expect(prose).toMatch(/no issue carries line/)
    expect(prose).toMatch(/an issue on a step carries step;/)
    expect(prose).toMatch(/at any depth take their defaults/)
    expect(prose).toContain('Invalid JSON')
    expect(prose).toContain('413')
  })
})

test.describe('enums and node-ref unions match the TypeScript constants', () => {
  const stepWaits: Record<StepWait, true> = {
    resources: true,
    villagers: true,
    population: true,
    prerequisite: true,
    trigger: true,
    'earlier-step': true,
  }

  function acceptedValues(name: string): string[] {
    const schema = schemas[name]
    return schema.enum ?? schema.oneOf.flatMap((variant: { $ref: string }) => acceptedValues(variant.$ref.split('/').pop()!))
  }

  test('FiniteGatherNodeId, DepositRef, Severity and StepWait enumerate the TypeScript values', () => {
    expect(schemas.FiniteGatherNodeId.enum).toEqual(FINITE_GATHER_NODES)
    expect(schemas.DepositRef.enum).toEqual(['gold#2', 'gold#3', 'gold#4', 'gold#5', 'gold#6', 'gold#7', 'gold#8'])
    expect(schemas.Severity.enum).toEqual(SEVERITIES)
    expect(schemas.StepWait.enum).toEqual(Object.keys(stepWaits))
  })

  test('CivId enumerates CIV_IDS', () => {
    expect(schemas.CivId.enum).toEqual(CIV_IDS)
  })

  test('SpendCategory enumerates the TypeScript categories', () => {
    const spendCategories: Record<SpendCategory, true> = { villagers: true, military: true, buildings: true, research: true }
    expect(schemas.SpendCategory.enum).toEqual(Object.keys(spendCategories))
  })

  test('NodeRef accepts exactly NODE_REFS and FiniteNodeRef exactly FINITE_NODE_REFS', () => {
    expect([...acceptedValues('NodeRef')].sort()).toEqual([...NODE_REFS].sort())
    expect([...acceptedValues('FiniteNodeRef')].sort()).toEqual([...FINITE_NODE_REFS].sort())
    for (const ref of NODE_REFS) {
      expectValid('NodeRef', ref)
    }
    for (const ref of FINITE_NODE_REFS) {
      expectValid('FiniteNodeRef', ref)
    }
    for (const bad of ['gold#1', 'gold#9', 'wood#2']) {
      expectInvalid('NodeRef', bad)
    }
    for (const infinite of ['farm', 'wood']) {
      expectInvalid('FiniteNodeRef', infinite)
    }
  })
})

test.describe('bounds match SIM_INPUT_BOUNDS', () => {
  type Variant = { properties: Record<string, { const?: string } & Record<string, unknown>> }
  const variant = (action: string) => schemas.BuildStep.oneOf.find((v: Variant) => v.properties.action.const === action)
  const trigger = (kind: string) => schemas.Trigger.oneOf.find((v: Variant) => v.properties.kind.const === kind)
  const overrides = schemas.SimInputOverrides.properties
  const trip = schemas.TripInputOverrides.properties

  const locations: Record<keyof typeof SIM_INPUT_BOUNDS, () => Record<string, unknown>[]> = {
    textChars: () => [],
    steps: () => [],
    durationSeconds: () => [overrides.durationSeconds, schemas.SaveBuildRequest.properties.durationSeconds],
    triggerSeconds: () => [trigger('time').properties.seconds],
    triggerCount: () => [trigger('villagers').properties.count],
    triggerAtLeast: () => [trigger('bank').properties.atLeast],
    count: () => [variant('produce').properties.count, variant('move').properties.count.oneOf[0]],
    repeat: () => ['produce', 'rally', 'pause', 'build', 'research', 'move'].map((a) => variant(a).properties.repeat),
    skipAfterSeconds: () => ['produce', 'rally', 'pause', 'build', 'research', 'move'].map((a) => variant(a).properties.skipAfterSeconds),
    builders: () => [variant('build').properties.builders],
    houseBuilders: () => [overrides.houseBuilders],
    instance: () => ['produce', 'rally', 'pause'].map((a) => variant(a).properties.instance),
    walkSeconds: () => [overrides.walkSeconds, ...['produce', 'rally', 'build', 'move'].map((a) => variant(a).properties.walkSeconds)],
    startVillagers: () => [schemas.BuildStart.properties.villagers.additionalProperties],
    walkSecondsCamp: () => [trip.walkSecondsCamp],
    walkSecondsTownCenter: () => [trip.walkSecondsTownCenter],
    dropOffSeconds: () => [trip.dropOffSeconds],
    influenceCoverage: () => [overrides.influenceCoverage.additionalProperties],
    nodeAmount: () => [overrides.nodeAmounts.additionalProperties.oneOf[0]],
  }

  test('steps cap, and SimulateRequest requires buildOrder and forbids text', () => {
    expect(schemas.BuildOrder.properties.steps.maxItems).toBe(SIM_INPUT_BOUNDS.steps.max)
    expect(schemas.SimulateRequest.properties).not.toHaveProperty('text')
    expect(schemas.SimulateRequest.required).toEqual(['buildOrder'])
    expect(schemas.SimulateRequest.not.required).toEqual(['text'])
  })

  for (const [name, bound] of Object.entries(SIM_INPUT_BOUNDS)) {
    if (name === 'textChars' || name === 'steps') continue
    test(`${name} is ${bound.integer ? 'an integer' : 'a number'} in ${bound.min}..${bound.max} everywhere it appears`, () => {
      const found = locations[name as keyof typeof SIM_INPUT_BOUNDS]()
      expect(found.length).toBeGreaterThan(0)
      for (const schema of found) {
        expect(schema).toMatchObject({ type: bound.integer ? 'integer' : 'number', minimum: bound.min, maximum: bound.max })
      }
    })
  }
})

test.describe('examples', () => {
  test('every example validates against its schema', () => {
    for (const { value } of Object.values<{ value: unknown }>(requestExamples)) {
      expectValid('SimulateRequest', value)
    }
    for (const { value } of Object.values<{ value: unknown }>(okExamples)) {
      expectValid('SimulationResult', value)
    }
    for (const { value } of Object.values<{ value: unknown }>(errorExamples)) {
      expectValid('SimulateError', value)
    }
    expectValid('FightError', operation.responses['405'].content['application/json'].example)
  })

  test('every request example has a 200 example under the same name', () => {
    expect(keys(requestExamples)).toEqual(keys(okExamples))
  })

  test('the 200 examples show a warning, a marker and a run-out numbered deposit between them', () => {
    const bodies = Object.values<{ value: any }>(okExamples).map((e) => e.value)
    expect(bodies.some((b) => b.warnings.length > 0)).toBe(true)
    expect(bodies.some((b) => b.markers.length > 0)).toBe(true)
    expect(
      bodies.some((b) => b.depletions.some((d: any) => /#\d+$/.test(d.node) && typeof d.depletedAt === 'number')),
    ).toBe(true)
  })

  for (const name of Object.keys(requestExamples)) {
    test(`the ${name} request example returns the documented 200 body`, async ({ request }) => {
      expect(await expect200(request, requestExamples[name].value)).toEqual(okExamples[name].value)
    })
  }

  const errorRequests: Record<string, string> = {
    stepAndInputs: JSON.stringify({
      buildOrder: { civ: 'english', name: 'Bad producer', start: { rally: 'sheep' }, steps: [{ action: 'produce', producer: 'house', unit: 'villager' }] },
      inputs: { durationSeconds: 59 },
    }),
    missingBuildOrder: JSON.stringify({ inputs: { durationSeconds: 300 } }),
    removedText: JSON.stringify({ text: 'start 6 sheep -> sheep' }),
    notAnObject: '[]',
  }

  test('every 400 example has a request that reproduces it', () => {
    expect(keys(errorRequests)).toEqual(keys(errorExamples))
  })

  for (const [name, raw] of Object.entries(errorRequests)) {
    test(`the ${name} 400 example equals the real response`, async ({ request }) => {
      const response = await postSimulateRaw(request, raw)
      expect(response.status()).toBe(400)
      expect(await response.json()).toEqual(errorExamples[name].value)
    })
  }

  test('the 405 example equals the real GET response', async ({ request }) => {
    const response = await request.get(SIMULATE_PATH, { timeout: 10_000 })
    expect(response.status()).toBe(405)
    expect(await response.json()).toEqual(operation.responses['405'].content['application/json'].example)
  })
})

test.describe('real responses against the schemas', () => {
  test('a real 200 validates; an added property or a missing required one does not', async ({ request }) => {
    const body = await expect200(request, requestExamples.buildOrder.value)

    expectInvalid('SimulationResult', { ...body, extra: 1 })
    const { times, ...withoutTimes } = body
    expect(times.length).toBeGreaterThan(0)
    expectInvalid('SimulationResult', withoutTimes)

    const nested = structuredClone(body)
    nested.steps[0].extra = 1
    expectInvalid('SimulationResult', nested)
  })

  test('a real 200 with a spent category removed, or an extra spent key, does not validate', async ({ request }) => {
    const body = await expect200(request, requestExamples.buildOrder.value)

    const missing = structuredClone(body)
    delete missing.spent.research
    expectInvalid('SimulationResult', missing)

    const extra = structuredClone(body)
    extra.spent.other = [0]
    expectInvalid('SimulationResult', extra)
  })

  test('every productionBuildings series of a real 200 validates as a BuildingSeries; a missing key or an extra one does not', async ({ request }) => {
    const body = await expect200(request, requestExamples.buildOrder.value)
    expect(body.productionBuildings[0].baseId).toBe('capital-town-center')
    for (const series of body.productionBuildings) {
      expectValid('BuildingSeries', series)
      expect(series.counts).toHaveLength(body.times.length)
    }

    const { productionBuildings, ...withoutSeries } = body
    expect(productionBuildings.length).toBeGreaterThan(0)
    expectInvalid('SimulationResult', withoutSeries)

    const extra = structuredClone(body)
    extra.productionBuildings[0].extra = 1
    expectInvalid('SimulationResult', extra)
  })

  test('a real 200 with a skipped step validates; a skipped status without skippedAt does not', async ({ request }) => {
    const move = { action: 'move', count: 1, from: 'gold', to: 'wood', skipAfterSeconds: 30 }
    const body = await expect200(request, buildOrderBody([move, PRODUCE]))
    expect(body.steps[0]).toMatchObject({ status: 'skipped', armedAt: 0, skippedAt: 30 })
    expect(body.warnings.filter((w: SimWarning) => w.code === 'step-skipped')).toHaveLength(1)

    const withoutSkippedAt = { ...body.steps[0] }
    delete withoutSkippedAt.skippedAt
    expectInvalid('SimulationResult', { ...body, steps: [withoutSkippedAt, ...body.steps.slice(1)] })
  })

  test('a real 400 validates; an issue with an extra property does not', async ({ request }) => {
    const body = await expect400(request, buildOrderBody([{ ...PRODUCE, producer: 'house' }]))
    const mutated = structuredClone(body)
    mutated.issues[0].extra = 1
    expectInvalid('SimulateError', mutated)
  })

  test('a real 200 for an Abbasid wing research step validates', async ({ request }) => {
    const order = { civ: 'abbasid', name: 'Wing', start: START, steps: [PRODUCE, { action: 'research', tech: 'culture-wing' }] }
    const body = await expect200(request, { buildOrder: order })
    expect(body.notes).toContainEqual(expect.objectContaining({ code: 'tech-effect-ignored', step: 1, tech: 'culture-wing' }))
  })
})

test.describe('SimulateError issue cap', () => {
  const issue = (i: number) => ({ code: 'syntax', message: `m${i}`, line: i + 1 })
  const issues = (count: number) => Array.from({ length: count }, (_, i) => issue(i))

  test('a real capped response validates', async ({ request }) => {
    const unknownUnits = Array.from({ length: 101 }, (_, i) => ({ ...PRODUCE, unit: `no-such-unit-${i}` }))
    const json = await expect400(request, buildOrderBody(unknownUnits))
    expect(json.omittedIssues).toBe(1)
  })

  test('100 issues with omittedIssues validate; 100 issues without it validate', () => {
    expectValid('SimulateError', { error: 'm0', issues: issues(100), omittedIssues: 5 })
    expectValid('SimulateError', { error: 'm0', issues: issues(100) })
  })

  test('101 issues are schema-invalid', () => {
    expectInvalid('SimulateError', { error: 'm0', issues: issues(101), omittedIssues: 1 })
  })

  test('omittedIssues of 0 or a non-integer is schema-invalid', () => {
    expectInvalid('SimulateError', { error: 'm0', issues: issues(1), omittedIssues: 0 })
    expectInvalid('SimulateError', { error: 'm0', issues: issues(1), omittedIssues: 1.5 })
  })
})

test.describe('schema and server agree on requests', () => {
  test('the Trigger description pins the unknown-kind rule', () => {
    expect(schemas.Trigger.description).toMatch(/kind is not time, villagers, depleted or bank is invalid under this schema/)
    expect(schemas.Trigger.description).toContain('unknown-trigger-kind')
  })

  test('a trigger of unknown kind is schema-invalid and the server returns unknown-trigger-kind', async ({ request }) => {
    const body = buildOrderBody([{ ...PRODUCE, trigger: { kind: 'resource' } }])
    expectInvalid('SimulateRequest', body)
    const json = await expect400(request, body)
    expect(json.issues[0].code).toBe('unknown-trigger-kind')
  })

  test('a time trigger is schema-valid and the server accepts it', async ({ request }) => {
    const body = buildOrderBody([{ ...PRODUCE, trigger: { kind: 'time', seconds: 10 } }])
    expectValid('SimulateRequest', body)
    await expect200(request, body)
  })

  test('depleted and bank triggers and a reaction are schema-valid and the server accepts them', async ({ request }) => {
    const bodies = [
      buildOrderBody([{ ...PRODUCE, trigger: { kind: 'depleted', node: 'gold#3' } }]),
      buildOrderBody([{ ...PRODUCE, trigger: { kind: 'bank', resource: 'wood', atLeast: 400 } }]),
      buildOrderBody([{ action: 'move', count: 'all', from: 'sheep', to: 'wood', trigger: { kind: 'depleted', node: 'sheep' }, reaction: true }]),
    ]
    for (const body of bodies) {
      expectValid('SimulateRequest', body)
      await expect200(request, body)
    }
  })

  test('a reaction on a time trigger is schema-valid and the server rejects it as invalid', async ({ request }) => {
    const body = buildOrderBody([{ ...PRODUCE, trigger: { kind: 'time', seconds: 10 }, reaction: true }])
    expectValid('SimulateRequest', body)
    const json = await expect400(request, body)
    expect(json.issues.map((i: BuildOrderIssue) => i.code)).toEqual(['invalid'])
  })

  test('a request with text is schema-invalid and the server rejects it with the removed-text issue', async ({ request }) => {
    const body = { text: 'start 6 sheep -> sheep' }
    expectInvalid('SimulateRequest', body)
    const json = await expect400(request, body)
    expect(json.issues).toEqual([{ code: 'syntax', message: 'request: text is no longer accepted; convert the paste to buildOrder and send that' }])
  })

  test('a request with a numbered deposit, move all and nodeAmounts is schema-valid and its 200 validates as a SimulationResult', async ({ request }) => {
    const body = {
      buildOrder: {
        civ: 'english',
        name: 'Deposits',
        start: { villagers: { gold: 6 }, rally: 'gold' },
        steps: [{ action: 'move', count: 'all', from: 'gold', to: 'gold#2', trigger: { kind: 'time', seconds: 120 } }],
      },
      inputs: { nodeAmounts: { gold: 300, 'gold#2': 2500, berry: null } },
    }
    expectValid('SimulateRequest', body)
    const json = await expect200(request, body)
    expect(json.depletions.map((d: NodeDepletion) => d.node)).toContain('gold#2')
    expect(json.depletions.find((d: NodeDepletion) => d.node === 'gold#2').amount).toBe(2500)
    expect(json.warnings.some((w: SimWarning) => w.code === 'node-depleted')).toBe(true)
  })

  test('nodeAmounts on an infinite node is schema-invalid and the server rejects it', async ({ request }) => {
    const body = { ...buildOrderBody([PRODUCE]), inputs: { nodeAmounts: { farm: 500 } } }
    expectInvalid('SimulateRequest', body)
    const json = await expect400(request, body)
    expect(json.issues[0].code).toBe('invalid')
  })

  test('count all on produce is schema-invalid and the server rejects it', async ({ request }) => {
    const body = buildOrderBody([{ ...PRODUCE, count: 'all' }])
    expectInvalid('SimulateRequest', body)
    const json = await expect400(request, body)
    expect(json.issues[0].code).toBe('syntax')
  })

  test('both text and buildOrder is schema-invalid and the server rejects it', async ({ request }) => {
    const body = { ...buildOrderBody([PRODUCE]), text: 'start 6 sheep -> sheep' }
    expectInvalid('SimulateRequest', body)
    const json = await expect400(request, body)
    expect(json.issues).toEqual([{ code: 'syntax', message: 'request: text is no longer accepted; convert the paste to buildOrder and send that' }])
  })
})

test.describe('exported types match the spec', () => {
  const simulateRequest: Record<keyof SimulateRequest, true> = { buildOrder: true, inputs: true }
  const simulateError: Record<keyof SimulateError, true> = { error: true, issues: true, omittedIssues: true }
  const tripInputOverrides: Record<keyof TripInputOverrides, true> = { walkSecondsCamp: true, walkSecondsTownCenter: true, dropOffSeconds: true }
  const simInputOverrides: Record<keyof SimInputOverrides, true> = {
    durationSeconds: true,
    trips: true,
    walkSeconds: true,
    autoHouses: true,
    houseBuilders: true,
    houseBuilderSource: true,
    influenceCoverage: true,
    nodeAmounts: true,
  }
  const buildOrder: Record<keyof BuildOrder, true> = { civ: true, name: true, source: true, start: true, steps: true }
  const buildStart: Record<keyof BuildStart, true> = { villagers: true, rally: true }
  const simulationResult: Record<keyof SimulationResult, true> = {
    civ: true,
    durationSeconds: true,
    sampleSeconds: true,
    times: true,
    unitsProduced: true,
    productionBuildings: true,
    gatherRates: true,
    gatherers: true,
    floating: true,
    gathered: true,
    spent: true,
    spawnedPopulation: true,
    populationCapReachedAt: true,
    steps: true,
    ages: true,
    notes: true,
    depletions: true,
    warnings: true,
    markers: true,
  }
  const chartMarker: Record<keyof ChartMarker, true> = { kind: true, label: true, at: true, unit: true }
  const nodeDepletion: Record<keyof NodeDepletion, true> = { node: true, amount: true, depletedAt: true }
  type WarningKeys<C extends SimWarning['code']> = Record<keyof Extract<SimWarning, { code: C }>, true>
  const nodeWarning = { code: true, severity: true, message: true, node: true, at: true, idleVillagers: true } as const
  const simWarningVariants: [
    WarningKeys<'node-depleted'>,
    WarningKeys<'idle-arrival'>,
    WarningKeys<'farm-idle'>,
    WarningKeys<'step-stuck'>,
    WarningKeys<'step-skipped'>,
  ] = [
    nodeWarning,
    nodeWarning,
    { code: true, severity: true, message: true, at: true, idleVillagers: true },
    { code: true, severity: true, message: true, step: true, waitingOn: true, at: true },
    { code: true, severity: true, message: true, step: true, waitingOn: true, at: true },
  ]
  const unitSeries: Record<keyof UnitSeries, true> = { unitId: true, baseId: true, name: true, lineName: true, tier: true, counts: true }
  const buildingSeries: Record<keyof BuildingSeries, true> = { baseId: true, name: true, counts: true }
  const stepTiming: Record<keyof StepTiming, true> = { step: true, source: true, copy: true, status: true, armedAt: true, startedAt: true, completedAt: true, skippedAt: true, waitSeconds: true, waitingOn: true, waitBreakdown: true, waitingFor: true, waitDetails: true }
  const stepWaitEntry: Record<keyof StepWaitEntry, true> = { detail: true, seconds: true }
  type DetailKeys<K extends StepWaitDetail['kind']> = Record<keyof Extract<StepWaitDetail, { kind: K }>, true>
  const stepWaitDetailVariants: [
    DetailKeys<'age'>,
    DetailKeys<'building'>,
    DetailKeys<'building-busy'>,
    DetailKeys<'research'>,
    DetailKeys<'villagers'>,
    DetailKeys<'population'>,
    DetailKeys<'resources'>,
  ] = [
    { kind: true, age: true, landmark: true },
    { kind: true, buildings: true, instance: true },
    { kind: true, buildings: true, instance: true, every: true },
    { kind: true, tech: true },
    { kind: true, node: true, needed: true, available: true },
    { kind: true, needed: true, used: true, supply: true },
    { kind: true, short: true },
  ]
  const buildOrderIssue: Record<keyof BuildOrderIssue, true> = { code: true, message: true, step: true, line: true, suggestion: true }
  const buildOrderNote: Record<keyof BuildOrderNote, true> = { code: true, severity: true, message: true, step: true, tech: true, properties: true }

  const typeKeys: Record<string, object> = {
    SimulateRequest: simulateRequest,
    SimulateError: simulateError,
    TripInputOverrides: tripInputOverrides,
    SimInputOverrides: simInputOverrides,
    BuildOrder: buildOrder,
    BuildStart: buildStart,
    SimulationResult: simulationResult,
    UnitSeries: unitSeries,
    BuildingSeries: buildingSeries,
    StepTiming: stepTiming,
    BuildOrderIssue: buildOrderIssue,
    BuildOrderNote: buildOrderNote,
    NodeDepletion: nodeDepletion,
    ChartMarker: chartMarker,
    StepWaitEntry: stepWaitEntry,
  }

  for (const [name, literal] of Object.entries(typeKeys)) {
    test(`${name} keys match the schema properties`, () => {
      expect(keys(literal)).toEqual(keys(schemas[name].properties))
    })
  }

  test('SimWarning variant keys match the schema variants', () => {
    simWarningVariants.forEach((literal, i) => {
      expect(keys(literal)).toEqual(keys(schemas.SimWarning.oneOf[i].properties))
    })
  })

  test('StepWaitDetail variant keys match the schema variants', () => {
    stepWaitDetailVariants.forEach((literal, i) => {
      expect(keys(literal)).toEqual(keys(schemas.StepWaitDetail.oneOf[i].properties))
    })
  })
})
