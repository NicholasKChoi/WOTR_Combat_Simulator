import { test, expect, type APIRequestContext } from '@playwright/test'
import { INFINITE_NODES, postSimulate } from './helpers'
import { expectValid } from './openapi-schemas'

// next dev compiles the route on its first request, which can take longer than a simulation.
const WARM_UP_TIMEOUT_MS = 60_000

test.describe.configure({ timeout: 90_000 })

type Step = Record<string, unknown>
type Category = 'villagers' | 'military' | 'buildings' | 'research'
type Result = {
  times: number[]
  spent: Record<Category, number[]>
  floating: Record<'food' | 'wood' | 'gold' | 'stone', number[]>
  gatherRates: Record<'food' | 'wood' | 'gold' | 'stone', number[]>
  gatherers: Record<'food' | 'wood' | 'gold' | 'stone', number[]>
  steps: { status: string; startedAt: number | null; completedAt: number | null; armedAt: number | null; waitSeconds: number; waitBreakdown: { resources?: number }; waitDetails: { detail: { kind: string }; seconds: number }[] }[]
}

// The opening every case shares: villagers to 20, a house of wisdom and a mill, and the first wing, which makes
// the Feudal Age so the three economy techs can be researched. Step 4 is that wing.
const OPENING: Step[] = [
  { action: 'produce', producer: 'capital-town-center', unit: 'villager', count: 14 },
  { action: 'build', building: 'house-of-wisdom', from: 'wood', then: 'wood' },
  { trigger: { kind: 'villagers', count: 14 }, action: 'move', count: 7, from: 'sheep', to: 'gold' },
  { action: 'build', building: 'mill', from: 'sheep', then: 'sheep' },
  { action: 'research', tech: 'economic-wing' },
]
const AFTER_OPENING = OPENING.length

const atTime = (seconds: number, step: Step): Step => ({ trigger: { kind: 'time', seconds }, ...step })
const research = (tech: string): Step => ({ action: 'research', tech })
const buildFromWood = (building: string): Step => ({ action: 'build', building, from: 'wood', then: 'wood' })
const oneVillager: Step = { action: 'produce', producer: 'capital-town-center', unit: 'villager', count: 1 }

async function simulate(request: APIRequestContext, steps: Step[], durationSeconds: number, start?: unknown): Promise<Result> {
  const buildOrder = { civ: 'abbasid', name: 'Cost effects', start: start ?? { villagers: { sheep: 3, wood: 3 }, rally: 'sheep' }, steps: [...OPENING, ...steps] }
  const response = await postSimulate(request, { buildOrder, inputs: { durationSeconds, nodeAmounts: INFINITE_NODES } }, WARM_UP_TIMEOUT_MS)
  expect(response.status(), await response.text()).toBe(200)
  const body = await response.json()
  expectValid('SimulationResult', body)
  return body
}

// What one payment charged: the rise of a spent series over the sample holding the step's start. Each case spaces its
// payments so no other payment of that category lands in the same sample.
function paid(result: Result, category: Category, step: number): number {
  const { startedAt } = result.steps[step]
  const at = result.times.findIndex((time) => time >= startedAt!)
  return result.spent[category][at] - result.spent[category][at - 1]
}

test.describe('Abbasid cost techs through the simulate API', () => {
  test('after Fresh Foodstuffs a villager costs 30 food, and 50 before it', async ({ request }) => {
    const result = await simulate(request, [atTime(250, oneVillager), research('fresh-foodstuffs'), atTime(600, oneVillager)], 700)
    const [before, after] = [AFTER_OPENING, AFTER_OPENING + 2]
    expect(paid(result, 'villagers', before)).toBe(50)
    expect(paid(result, 'villagers', after)).toBe(30)
  })

  test('after Fertile Crescent the economy buildings cost 70% of their wood, and the farm stays at its full 75', async ({ request }) => {
    // A town center also costs 300 stone, which the discount leaves alone.
    const buildings = [
      ['house', 35],
      ['mill', 35],
      ['lumber-camp', 35],
      ['mining-camp', 35],
      ['dock', 52.5],
      ['town-center', 280 + 300],
      ['farm', 75],
    ] as const
    const steps = [
      research('fertile-crescent'),
      atTime(400, { action: 'move', count: 3, from: 'sheep', to: 'stone' }),
      ...buildings.map(([building], i) => atTime(500 + 100 * i, buildFromWood(building))),
    ]
    const result = await simulate(request, steps, 1300)
    const charged = buildings.map((_, i) => paid(result, 'buildings', AFTER_OPENING + 2 + i))
    expect(charged).toEqual(buildings.map(([, cost]) => cost))
  })

  test('Agriculture raises the food rate of the farmers by less than 15% and leaves the sheep rate where it was', async ({ request }) => {
    const farmers = 5
    const wing = research('military-wing')
    const farms: Step = atTime(1500, { action: 'build', building: 'farm', from: 'sheep', then: 'farm', repeat: farmers })
    const food = async (steps: Step[]) => {
      const { gatherRates, gatherers } = await simulate(request, steps, 2000)
      return { rate: gatherRates.food.at(-1)!, gatherers: gatherers.food.at(-1)! }
    }
    const [sheepWith, sheepWithout] = [await food([wing, research('agriculture')]), await food([wing])]
    const [farmsWith, farmsWithout] = [await food([wing, research('agriculture'), farms]), await food([wing, farms])]
    expect(sheepWith.rate).toBe(sheepWithout.rate)
    expect(farmsWith.gatherers).toBe(sheepWithout.gatherers)
    // The farmers' share of the food rate: what is left after the sheep gatherers, who gather as in the sheep-only run.
    const sheepShare = (sheepWithout.rate / sheepWithout.gatherers) * (sheepWithout.gatherers - farmers)
    const [boosted, plain] = [farmsWith.rate - sheepShare, farmsWithout.rate - sheepShare]
    expect(boosted).toBeGreaterThan(plain)
    expect(boosted / plain).toBeLessThan(1.15)
  })

  test('after Preservation of Knowledge technologies, a wing included, cost 80% and a villager and a house cost what they did', async ({ request }) => {
    const later: Step[] = [atTime(400, oneVillager), atTime(450, buildFromWood('house')), atTime(500, research('fertile-crescent')), research('military-wing')]
    const without = await simulate(request, later, 1500)
    const withPok = await simulate(request, [research('preservation-of-knowledge'), ...later], 1500)
    const charged = (result: Result, first: number) => ({
      villager: paid(result, 'villagers', first),
      house: paid(result, 'buildings', first + 1),
      tech: paid(result, 'research', first + 2),
      wing: paid(result, 'research', first + 3),
    })
    const [before, after] = [charged(without, AFTER_OPENING), charged(withPok, AFTER_OPENING + 1)]
    expect(before).toEqual({ villager: 50, house: 50, tech: 100, wing: 1800 })
    expect(after).toEqual({ villager: 50, house: 50, tech: 80, wing: 1440 })
  })

  test('a step waiting on wood starts when Fertile Crescent completes if the bank covers the new price but not the old', async ({ request }) => {
    // The wood gatherers leave before the tech starts, so the wood bank only falls: the houses drain it to under 50.
    const steps = [
      atTime(284, { action: 'move', count: 3, from: 'wood', to: 'gold' }),
      research('fertile-crescent'),
      { action: 'build', building: 'house', from: 'sheep', then: 'sheep', repeat: 12 },
    ]
    const result = await simulate(request, steps, 600)
    const tech = result.steps[AFTER_OPENING + 1]
    const houses = result.steps.slice(AFTER_OPENING + 2)
    const stuck = houses.find((house) => house.startedAt !== null && house.startedAt >= tech.completedAt!)
    const startedBefore = houses.filter((house) => house.startedAt !== null && house.startedAt < tech.completedAt!).length
    const bankAtCompletion = result.floating.wood[result.times.findIndex((time) => time >= tech.completedAt!) - 1]
    expect(bankAtCompletion).toBeGreaterThanOrEqual(35)
    expect(bankAtCompletion).toBeLessThan(50)
    expect(startedBefore).toBeGreaterThan(0)
    expect(stuck?.startedAt).toBe(tech.completedAt)
    expect(houses.filter((house) => house.startedAt !== null)).toHaveLength(startedBefore + 1)
    expect(stuck!.waitSeconds).toBeCloseTo(tech.completedAt! - stuck!.armedAt!, 6)
    expect(stuck!.waitBreakdown.resources).toBeCloseTo(stuck!.waitSeconds, 6)
    expect(stuck!.waitDetails.map((wait) => [wait.detail.kind, wait.seconds])).toEqual([['resources', stuck!.waitSeconds]])
  })

  test('the three cost techs are accepted in a build order, and improved-processing is still rejected as an unknown effect', async ({ request }) => {
    const accepted = await simulate(request, [research('fresh-foodstuffs'), research('fertile-crescent'), research('preservation-of-knowledge')], 700)
    expect(accepted.steps.slice(AFTER_OPENING).map((step) => step.status)).toEqual(['completed', 'completed', 'completed'])
    const buildOrder = { civ: 'abbasid', name: 'Rejected', start: { villagers: { sheep: 3, wood: 3 }, rally: 'sheep' }, steps: [research('improved-processing')] }
    const response = await postSimulate(request, { buildOrder }, WARM_UP_TIMEOUT_MS)
    expect(response.status()).toBe(400)
    const { issues } = await response.json()
    expect(issues.map((issue: { code: string }) => issue.code)).toEqual(['unknown-tech-effect'])
  })
})
