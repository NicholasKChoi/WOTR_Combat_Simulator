import { test, expect, type APIRequestContext } from '@playwright/test'
import { WARM_UP_TIMEOUT_MS, buildOrderFrom, postSimulate, type Timing } from './helpers'

test.describe.configure({ timeout: 60_000 })

type Warning = { code: string; at: number; severity: string; step?: number; waitingOn?: string; message: string }
type Result = { durationSeconds: number; warnings: Warning[]; steps: Timing[] }
type Issue = { code: string; step?: number; message: string }

const START = 'start 6 sheep -> sheep'
const orderText = (...steps: string[]) => [START, ...steps].join('\n')
const totalOf = (seconds: Iterable<number>) => [...seconds].reduce((total, value) => total + value, 0)
const warningsOf = (result: Result, code: string) => result.warnings.filter((warning) => warning.code === code)

async function runText(request: APIRequestContext, text: string, inputs: Record<string, unknown> = {}): Promise<Result> {
  const response = await postSimulate(request, { inputs, buildOrder: buildOrderFrom(text) })
  expect(response.ok(), await response.text()).toBe(true)
  return response.json()
}

test.beforeAll(async ({ request }) => {
  await postSimulate(request, { buildOrder: buildOrderFrom(START) }, WARM_UP_TIMEOUT_MS)
})

test.describe('skipAfterSeconds on the request', () => {
  const actions: [string, Record<string, unknown>][] = [
    ['produce', { action: 'produce', producer: 'capital-town-center', unit: 'villager' }],
    ['rally', { action: 'rally', producer: 'capital-town-center', to: 'wood' }],
    ['pause', { action: 'pause', producer: 'capital-town-center' }],
    ['build', { action: 'build', from: 'wood', building: 'house' }],
    ['research', { action: 'research', tech: 'wheelbarrow' }],
    ['move', { action: 'move', count: 1, from: 'sheep', to: 'wood' }],
  ]
  const order = (step: unknown) => ({ buildOrder: { civ: 'english', name: 'Skip', start: { rally: 'sheep', villagers: { sheep: 6 } }, steps: [step] } })

  for (const [action, step] of actions) {
    test(`${action} accepts 1 and 3600`, async ({ request }) => {
      for (const skipAfterSeconds of [1, 3600]) {
        const response = await postSimulate(request, order({ ...step, skipAfterSeconds }), WARM_UP_TIMEOUT_MS)
        expect(response.status(), await response.text()).toBe(200)
      }
    })

    for (const [value, code] of [
      [0, 'out-of-range'],
      [3601, 'out-of-range'],
      [2.5, 'out-of-range'],
      ['30', 'syntax'],
      [true, 'syntax'],
      [null, 'syntax'],
    ] as const) {
      test(`${action} with skipAfterSeconds ${JSON.stringify(value)} is one ${code} issue naming the field`, async ({ request }) => {
        const response = await postSimulate(request, order({ ...step, skipAfterSeconds: value }), WARM_UP_TIMEOUT_MS)
        expect(response.status(), await response.text()).toBe(400)
        const issues: Issue[] = (await response.json()).issues
        expect(issues).toHaveLength(1)
        expect(issues[0]).toMatchObject({ code, step: 0 })
        expect(issues[0].message).toContain('skipAfterSeconds')
      })
    }
  }
})

test.describe('the skip marker in paste text', () => {
  test('a start line with the suffix is a syntax issue with its message', () => {
    expect(() => buildOrderFrom('start 6 sheep -> sheep skip after 30s')).toThrow("line 1: 'start' takes no 'skip after'")
  })

  test('the suffix is read into the step the API simulates', async ({ request }) => {
    const result = await runText(request, orderText('@0:20 move 1 gold to wood skip after 13s', 'rally capital-town-center -> wood'), { durationSeconds: 120 })
    expect(result.steps[0]).toMatchObject({ status: 'skipped', armedAt: 20, skippedAt: 33 })
  })
})

test.describe('a skipped step through the API', () => {
  test('is skipped at exactly armedAt + N and the next step starts in that instant', async ({ request }) => {
    const result = await runText(request, orderText('@0:20 move 1 gold to wood skip after 13s', 'rally capital-town-center -> wood'), { durationSeconds: 120 })
    expect(result.steps[0]).toMatchObject({ status: 'skipped', armedAt: 20, startedAt: null, skippedAt: 33, waitingOn: 'villagers' })
    expect(result.steps[1]).toMatchObject({ status: 'completed', armedAt: 33, startedAt: 33, skippedAt: null })
  })

  test('has wait accounting that stops at the skip and one info warning that is not step-stuck', async ({ request }) => {
    const result = await runText(request, orderText('@0:20 move 1 gold to wood skip after 13s', 'rally capital-town-center -> wood'), { durationSeconds: 120 })
    const skipped = result.steps[0]
    expect(skipped.waitSeconds).toBe(13)
    expect(totalOf(Object.values(skipped.waitBreakdown))).toBeCloseTo(13, 9)
    expect(totalOf(skipped.waitDetails.map((entry) => entry.seconds))).toBeCloseTo(13, 9)
    const warnings = warningsOf(result, 'step-skipped')
    expect(warnings).toHaveLength(1)
    expect(warnings[0]).toMatchObject({ severity: 'info', step: 0, at: 33, waitingOn: 'villagers' })
    expect(warnings[0].message).toBe('step 1 (move) was skipped at 0:33 while waiting on villagers, from 0:20.')
    expect(warningsOf(result, 'step-stuck')).toEqual([])
  })

  test('is not skipped when an event due at armedAt + N makes it startable', async ({ request }) => {
    const result = await runText(request, orderText('move 1 sheep to gold walk 10s', 'move 1 gold to wood skip after 10s'), { durationSeconds: 120 })
    expect(result.steps[1]).toMatchObject({ status: 'completed', armedAt: 0, startedAt: 10, skippedAt: null })
    expect(warningsOf(result, 'step-skipped')).toEqual([])
  })

  test('keeps waiting with a larger N or none while a smaller N is skipped', async ({ request }) => {
    const result = await runText(request, orderText('move 1 gold to wood skip after 10s', 'move 1 gold to wood skip after 500s'), { durationSeconds: 120 })
    expect(result.steps[0]).toMatchObject({ status: 'skipped', skippedAt: 10 })
    expect(result.steps[1]).toMatchObject({ status: 'waiting', armedAt: 10, skippedAt: null })
    const none = await runText(request, orderText('move 1 gold to wood', 'rally capital-town-center -> wood'), { durationSeconds: 120 })
    expect(none.steps[0]).toMatchObject({ status: 'waiting', skippedAt: null })
  })

  test('is waiting with step-stuck and no skip warning when armedAt + N is after the run ends', async ({ request }) => {
    const result = await runText(request, orderText('move 1 gold to wood skip after 200s'), { durationSeconds: 120 })
    expect(result.steps[0]).toMatchObject({ status: 'waiting', skippedAt: null })
    expect(warningsOf(result, 'step-stuck')).toHaveLength(1)
    expect(warningsOf(result, 'step-skipped')).toEqual([])
  })

  test('skips each copy of a repeated step on its own timer and names the copy', async ({ request }) => {
    const result = await runText(request, orderText('move 1 gold to wood x3 skip after 10s'), { durationSeconds: 120 })
    expect(result.steps.map((s) => [s.copy, s.status, s.armedAt, s.skippedAt])).toEqual([
      [1, 'skipped', 0, 10],
      [2, 'skipped', 10, 20],
      [3, 'skipped', 20, 30],
    ])
    const messages = warningsOf(result, 'step-skipped').map((w) => w.message)
    expect(messages).toHaveLength(3)
    expect(messages[1]).toContain('copy 2 of 3')
  })

  test('never skips a step that started, whatever N is', async ({ request }) => {
    const result = await runText(request, orderText('build house from sheep skip after 1s'), { durationSeconds: 300 })
    expect(result.steps[0].status).toMatch(/^(completed|in-progress)$/)
    expect(result.steps[0].skippedAt).toBeNull()
    expect(warningsOf(result, 'step-skipped')).toEqual([])
  })

  test('leaves a step whose trigger never holds as not-reached', async ({ request }) => {
    const result = await runText(request, orderText('when wood >= 100000 move 1 sheep to wood skip after 5s'), { durationSeconds: 120 })
    expect(result.steps[0]).toMatchObject({ status: 'not-reached', armedAt: null, skippedAt: null })
  })

  test('skips a reaction N seconds after it armed', async ({ request }) => {
    const result = await runText(request, orderText('whenever sheep runs out move 1 gold to wood skip after 15s', 'rally capital-town-center -> wood'), { durationSeconds: 400, nodeAmounts: { sheep: 0 } })
    expect(result.steps[0]).toMatchObject({ status: 'skipped', armedAt: 0, skippedAt: 15 })
  })

  test('lists skip warnings in time order, by step index at one instant, and gives skippedAt only to skipped timings', async ({ request }) => {
    const result = await runText(request, orderText('move 1 gold to wood skip after 10s', 'move 1 gold to wood x2 skip after 10s'), { durationSeconds: 60 })
    const skips = warningsOf(result, 'step-skipped')
    expect(skips.map((w) => [w.at, w.step])).toEqual([
      [10, 0],
      [20, 1],
      [30, 2],
    ])
    for (const timing of result.steps) expect(timing.skippedAt === null).toBe(timing.status !== 'skipped')

    const sameInstant = await runText(request, orderText('whenever sheep runs out move 1 gold to wood skip after 10s', 'move 1 gold to wood skip after 10s'), {
      durationSeconds: 60,
      nodeAmounts: { sheep: 0 },
    })
    expect(warningsOf(sameInstant, 'step-skipped').map((w) => [w.at, w.step])).toEqual([
      [10, 0],
      [10, 1],
    ])
  })
})
