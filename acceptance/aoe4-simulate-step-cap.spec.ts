import { test, expect } from '@playwright/test'
import { WARM_UP_TIMEOUT_MS, buildOrderFrom, postSimulate, type Timing } from './helpers'
import { costlySimulateBuild } from '../lib/aoe4-build-order/cap-test-helpers'
import { expandedStepCount } from '../lib/aoe4-build-order/repeat'
import { SIM_INPUT_BOUNDS } from '../lib/aoe4-build-order/schema'

// Half of 10 s, the smallest default function duration Vercel gives on any plan; the route exports no maxDuration.
const CEILING_MS = 5_000

test.describe.configure({ timeout: 120_000 })

const order = costlySimulateBuild(SIM_INPUT_BOUNDS.steps.max)

test.beforeAll(async ({ request }) => {
  await postSimulate(request, { buildOrder: buildOrderFrom('start 6 sheep -> sheep') }, WARM_UP_TIMEOUT_MS)
})

test('the costly build at the step cap and the longest duration answers 200 with every step within the ceiling', async ({ request }) => {
  expect(expandedStepCount(order.steps)).toBe(SIM_INPUT_BOUNDS.steps.max)
  expect(order.steps.some((step) => step.reaction === true)).toBe(true)
  expect(order.steps.some((step) => step.action === 'build' && (step.repeat ?? 1) > 1)).toBe(true)
  expect(order.steps.some((step) => step.action === 'produce')).toBe(true)

  const started = Date.now()
  const response = await postSimulate(request, { buildOrder: order, inputs: { durationSeconds: SIM_INPUT_BOUNDS.durationSeconds.max } }, WARM_UP_TIMEOUT_MS)
  const elapsed = Date.now() - started
  expect(response.status(), (await response.text()).slice(0, 300)).toBe(200)
  const result: { durationSeconds: number; steps: Timing[] } = await response.json()
  expect(result.durationSeconds).toBe(SIM_INPUT_BOUNDS.durationSeconds.max)
  const { steps } = result
  expect(steps).toHaveLength(SIM_INPUT_BOUNDS.steps.max)
  const isReaction = (timing: Timing) => order.steps[timing.source].reaction === true
  expect(steps.some((timing) => !isReaction(timing) && timing.waitSeconds > 0)).toBe(true)
  expect(steps.some((timing) => isReaction(timing) && timing.startedAt === null)).toBe(true)
  expect(elapsed).toBeLessThan(CEILING_MS)
})
