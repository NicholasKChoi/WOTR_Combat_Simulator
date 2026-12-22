import { test, expect, type APIRequestContext } from '@playwright/test'
import { INFINITE_NODES, postSimulate } from './helpers'
import { expectValid } from './openapi-schemas'

// next dev compiles the route on its first request, which can take longer than a simulation.
const WARM_UP_TIMEOUT_MS = 60_000

test.describe.configure({ timeout: 120_000 })

type Step = Record<string, unknown>
type Result = {
  gatherRates: { wood: number[] }
  gatherers: { wood: number[] }
  depletions: { node: string; amount: number | null; depletedAt: number | null }[]
  steps: { status: string; completedAt: number | null }[]
  notes: { code: string; step: number }[]
}

// The capital town center and a House of Wisdom count, plus one mining camp per extra building.
const HOUSE_OF_WISDOM = { action: 'build', building: 'house-of-wisdom', from: 'wood', then: 'wood' }
const camps = (count: number): Step => ({ action: 'build', building: 'mining-camp', from: 'wood', then: 'wood', repeat: count })
const START = { villagers: { sheep: 4, wood: 2 }, rally: 'wood' }
const VILLAGERS: Step = { action: 'produce', producer: 'capital-town-center', unit: 'villager', count: 24 }

async function simulate(request: APIRequestContext, steps: Step[], inputs: Record<string, unknown>): Promise<Result> {
  const buildOrder = { civ: 'abbasid', name: 'Golden Age', start: START, steps }
  const response = await postSimulate(request, { buildOrder, inputs: { durationSeconds: 3600, ...inputs } }, WARM_UP_TIMEOUT_MS)
  expect(response.status(), await response.text()).toBe(200)
  const body = await response.json()
  expectValid('SimulationResult', body)
  return body
}

// Mean wood income per gatherer per minute at the last sample, after every step has finished.
function finalWoodRate(result: Result): number {
  expect(result.steps.map((s) => s.status), JSON.stringify(result.steps.at(-1))).not.toContain('waiting')
  expect(result.steps.map((s) => s.status)).not.toContain('not-reached')
  const last = result.gatherRates.wood.length - 1
  expect(result.gatherers.wood[last]).toBeGreaterThan(0)
  return result.gatherRates.wood[last] / result.gatherers.wood[last]
}

const wood = (request: APIRequestContext, steps: Step[], share?: number) =>
  simulate(request, steps, {
    nodeAmounts: INFINITE_NODES,
    ...(share === undefined ? {} : { influenceCoverage: { 'house-of-wisdom': share } }),
  }).then(finalWoodRate)

// 19 counted buildings: the town center, the House of Wisdom and 17 mining camps (tier 1 needs 10, tier 2 needs 20).
const NINETEEN = [VILLAGERS, HOUSE_OF_WISDOM, camps(17)]

test.describe('the Abbasid Golden Age through the simulate API', () => {
  test('the first tier raises the wood rate per villager, by at most its gather rate', async ({ request }) => {
    const full = await wood(request, NINETEEN)
    const none = await wood(request, NINETEEN, 0)
    expect(full / none).toBeGreaterThan(1.05)
    expect(full / none).toBeLessThanOrEqual(1.15 + 1e-9)
  })

  test('a share of 0.5 floors 19 counted buildings to 9 points, below the first tier', async ({ request }) => {
    const floored = await wood(request, NINETEEN, 0.5)
    const none = await wood(request, NINETEEN, 0)
    expect(floored).toBeCloseTo(none, 6)
    expect(await wood(request, NINETEEN)).toBeGreaterThan(floored * 1.05)
  })

  test('no tier applies without a House of Wisdom, however many buildings are counted', async ({ request }) => {
    const noWisdom = await wood(request, [VILLAGERS, camps(18)])
    const none = await wood(request, NINETEEN, 0)
    expect(noWisdom).toBeCloseTo(none, 6)
  })

  test('houses are not counted', async ({ request }) => {
    const withHouses = [VILLAGERS, HOUSE_OF_WISDOM, camps(7), { action: 'build', building: 'house', from: 'wood', then: 'wood', repeat: 12 }]
    const none = await wood(request, withHouses, 0)
    expect(await wood(request, withHouses)).toBeCloseTo(none, 6)
  })

  test('the Administration Wing raises only the bonus part of the rate, from its research', async ({ request }) => {
    const toGold: Step = { action: 'move', count: 6, from: 'wood', to: 'gold' }
    const researched = [...NINETEEN, toGold, { action: 'research', tech: 'administration-wing' }]
    const tier1 = await wood(request, [...NINETEEN, toGold])
    const none = await wood(request, [...NINETEEN, toGold], 0)
    const boosted = await wood(request, researched)
    expect(boosted).toBeGreaterThan(tier1 * 1.02)
    expect(boosted / none).toBeLessThanOrEqual(1 + 0.15 * 1.5 + 1e-9)
    expect(await wood(request, researched, 0)).toBeCloseTo(none, 6)
  })

  test('a share above 1 is still an out-of-range input issue', async ({ request }) => {
    const buildOrder = { civ: 'abbasid', name: 'x', start: START, steps: [VILLAGERS] }
    const response = await postSimulate(request, { buildOrder, inputs: { influenceCoverage: { 'house-of-wisdom': 1.5 } } }, WARM_UP_TIMEOUT_MS)
    expect(response.status()).toBe(400)
    const body = await response.json()
    expect(JSON.stringify(body.issues)).toContain('house-of-wisdom')
    expect(body.issues.map((issue: { code: string }) => issue.code)).toEqual(['out-of-range'])
  })
})

test.describe('the first mill brings an orchard of berries', () => {
  const berryStart = { villagers: { berry: 6 }, rally: 'berry' }
  const berryRun = (request: APIRequestContext, steps: Step[], nodeAmounts: Record<string, number | null>) =>
    postSimulate(
      request,
      { buildOrder: { civ: 'abbasid', name: 'Orchard', start: berryStart, steps }, inputs: { durationSeconds: 600, autoHouses: false, nodeAmounts } },
      WARM_UP_TIMEOUT_MS,
    ).then(async (response) => {
      expect(response.status(), await response.text()).toBe(200)
      return (await response.json()) as Result
    })
  const berry = (result: Result) => result.depletions.find((d) => d.node === 'berry')
  const MILL: Step = { action: 'build', building: 'mill', from: 'berry', then: 'berry' }
  const CAMP: Step = { action: 'build', building: 'lumber-camp', from: 'berry', then: 'berry' }

  test('a finite berry stock gains 800 food and runs out later with a mill than without', async ({ request }) => {
    const without = berry(await berryRun(request, [CAMP], { berry: 300 }))
    const withMill = berry(await berryRun(request, [MILL], { berry: 300 }))
    expect(without?.amount).toBe(300)
    expect(without?.depletedAt).not.toBeNull()
    expect(withMill?.amount).toBe(1100)
    expect(withMill?.depletedAt).toBeGreaterThan(without!.depletedAt! + 100)
  })

  test('a second mill adds nothing', async ({ request }) => {
    const second = berry(await berryRun(request, [MILL, MILL], { berry: 300 }))
    expect(second?.amount).toBe(1100)
  })

  test('an unlimited berry stock stays unlimited', async ({ request }) => {
    const result = berry(await berryRun(request, [MILL], { berry: null }))
    expect(result?.amount).toBeNull()
  })

  test('a berry stock that ran out before the mill is not topped up', async ({ request }) => {
    const result = await berryRun(request, [{ action: 'build', building: 'mill', from: 'berry', then: 'berry', trigger: { kind: 'time', seconds: 400 } }], { berry: 100 })
    expect(berry(result)?.amount).toBe(100)
    expect(berry(result)?.depletedAt).not.toBeNull()
    expect(berry(result)?.depletedAt).toBeLessThan(400)
  })
})
