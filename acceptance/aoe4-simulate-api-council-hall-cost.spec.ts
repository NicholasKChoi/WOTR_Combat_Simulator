import { test, expect } from '@playwright/test'
import english1tcCouncilHall from '../data/aoe4-build-order/builds/english-1tc-council-hall.json'
import snapshot from '../data/aoe4-build-order/aoe4world/english.json'
import { WARM_UP_TIMEOUT_MS, buildOrderFrom, postSimulate } from './helpers'

test.describe.configure({ timeout: 60_000 })

type Result = {
  spent: Record<'military', number[]>
  unitsProduced: { baseId: string; counts: number[] }[]
}

// Ends after the build's two opening Council Hall longbowmen and before any other military unit starts.
const DURATION = 380

async function simulate(request: Parameters<typeof postSimulate>[0], buildOrder: unknown, timeout?: number): Promise<Result> {
  const response = await postSimulate(request, { buildOrder, inputs: { durationSeconds: DURATION } }, timeout)
  expect(response.status(), await response.text()).toBe(200)
  return response.json()
}

// From the shipped snapshot, independent of the simulator: what a unit costs at a venue.
function unitCost(id: string, venue: string): number {
  const entry = snapshot.units.find((unit) => unit.id === id)!
  const row = entry.productionVariations?.find((variation) => variation.venue === venue)
  const { food, wood, gold, stone } = row?.costs ?? entry.costs
  return food + wood + gold + stone
}

test.beforeAll(async ({ request }) => {
  await simulate(request, buildOrderFrom('start 6 sheep -> sheep'), WARM_UP_TIMEOUT_MS)
})

test.describe('military spending on the prebuilt Council Hall build', () => {
  test('pays the Council Hall variation, not the entry cost, for each longbowman made at the Council Hall', async ({ request }) => {
    const result = await simulate(request, english1tcCouncilHall)
    const producedAtEnd = (baseId: string) => result.unitsProduced.filter((series) => series.baseId === baseId).reduce((sum, series) => sum + series.counts.at(-1)!, 0)
    // Preconditions: the only military units are the two Council Hall longbowmen, and the discount is real.
    expect(producedAtEnd('longbowman')).toBe(2)
    expect(producedAtEnd('spearman')).toBe(0)
    expect(unitCost('longbowman-2', 'council-hall')).toBeLessThan(unitCost('longbowman-2', 'archery-range'))
    expect(result.spent.military.at(-1)).toBe(2 * unitCost('longbowman-2', 'council-hall'))
  })
})
