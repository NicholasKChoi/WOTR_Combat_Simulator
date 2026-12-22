import { test, expect, type APIRequestContext } from '@playwright/test'
import { INFINITE_NODES, postSimulate } from './helpers'
import { expectValid } from './openapi-schemas'

// next dev compiles the route on its first request, which can take longer than a simulation.
const WARM_UP_TIMEOUT_MS = 60_000

test.describe.configure({ timeout: 60_000 })

type Step = Record<string, unknown>
type StepResult = {
  status: string
  startedAt: number | null
  completedAt: number | null
  waitDetails: { detail: { kind: string; age?: number; landmark?: { baseId: string; name: string } | null }; seconds: number }[]
}
type Result = {
  steps: StepResult[]
  ages: { age: number; reachedAt: number }[]
  markers: { kind: string; label: string; at: number }[]
  notes: { code: string; severity: string; step: number; tech: string; properties?: string[] }[]
}

const OPENING: Step[] = [
  { action: 'produce', producer: 'capital-town-center', unit: 'villager', count: 150 },
  { action: 'build', building: 'house-of-wisdom', from: 'wood', then: 'wood' },
  { trigger: { kind: 'villagers', count: 20 }, action: 'move', count: 14, from: 'sheep', to: 'gold' },
  { trigger: { kind: 'villagers', count: 40 }, action: 'move', count: 14, from: 'sheep', to: 'wood' },
  { trigger: { kind: 'villagers', count: 60 }, action: 'move', count: 14, from: 'sheep', to: 'gold' },
]
const WING_STEP = OPENING.length

const order = (steps: Step[]) => ({ civ: 'abbasid', name: 'Wings', start: { villagers: { sheep: 3, wood: 3 }, rally: 'sheep' }, steps: [...OPENING, ...steps] })

async function simulate(request: APIRequestContext, steps: Step[], durationSeconds = 3600): Promise<Result> {
  const response = await postSimulate(request, { buildOrder: order(steps), inputs: { durationSeconds, nodeAmounts: INFINITE_NODES } }, WARM_UP_TIMEOUT_MS)
  expect(response.status(), await response.text()).toBe(200)
  const body = await response.json()
  expectValid('SimulationResult', body)
  return body
}

const research = (tech: string): Step => ({ action: 'research', tech })
const ageUps = (result: Result) => result.markers.filter((m) => m.kind === 'age-up')

test.describe('an Abbasid wing advances the age through the simulate API', () => {
  test('two different wings researched in a row each advance one age at their own completion', async ({ request }) => {
    const result = await simulate(request, [research('economic-wing'), research('military-wing')])
    const [first, second] = [result.steps[WING_STEP], result.steps[WING_STEP + 1]]
    expect([first.status, second.status]).toEqual(['completed', 'completed'])
    expect(result.ages).toEqual([
      { age: 1, reachedAt: 0 },
      { age: 2, reachedAt: first.completedAt },
      { age: 3, reachedAt: second.completedAt },
    ])
    expect(ageUps(result)).toEqual([
      { kind: 'age-up', label: 'Feudal', at: first.completedAt },
      { kind: 'age-up', label: 'Castle', at: second.completedAt },
    ])
  })

  test('a step that needs an age 2 building starts at the wing completion and not earlier', async ({ request }) => {
    const result = await simulate(request, [research('economic-wing'), { action: 'build', building: 'archery-range', from: 'wood', then: 'wood' }])
    const [wing, range] = [result.steps[WING_STEP], result.steps[WING_STEP + 1]]
    expect(wing.completedAt).toBeGreaterThan(0)
    expect(range.startedAt).toBe(wing.completedAt)
  })

  test('the age wait of a step behind a wing in research names that wing as the awaited landmark', async ({ request }) => {
    const result = await simulate(request, [research('economic-wing'), { action: 'build', building: 'archery-range', from: 'wood', then: 'wood' }])
    const range = result.steps[WING_STEP + 1]
    const age = range.waitDetails.filter((w) => w.detail.kind === 'age')
    expect(age).toHaveLength(1)
    expect(age[0].detail).toEqual({ kind: 'age', age: 2, landmark: { baseId: 'economic-wing', name: 'Economic Wing' } })
    expect(age[0].seconds).toBeGreaterThan(0)
  })

  test('researching the same wing twice is rejected only as already researched, on the second step', async ({ request }) => {
    const response = await postSimulate(request, { buildOrder: order([research('economic-wing'), research('economic-wing')]) }, WARM_UP_TIMEOUT_MS)
    expect(response.status()).toBe(400)
    const { issues } = await response.json()
    expect(issues).toHaveLength(1)
    expect(issues[0]).toMatchObject({ code: 'invalid', step: WING_STEP + 1 })
  })

  test('a wing researched in the last age advances nothing, so no fifth age appears', async ({ request }) => {
    const result = await simulate(request, [research('economic-wing'), research('military-wing'), research('culture-wing'), research('administration-wing')], 3600)
    expect(result.ages.map((a) => a.age)).toEqual([1, 2, 3, 4])
    expect(result.ages[3].reachedAt).toBe(result.steps[WING_STEP + 2].completedAt)
    expect(ageUps(result)).toHaveLength(3)
  })
})

test.describe('wing research notes', () => {
  for (const tech of ['economic-wing', 'military-wing', 'culture-wing']) {
    test(`${tech} yields exactly one tech-effect-ignored note`, async ({ request }) => {
      const result = await simulate(request, [research(tech)])
      const notes = result.notes.filter((n) => n.step === WING_STEP)
      expect(notes).toHaveLength(1)
      expect(notes[0]).toMatchObject({ code: 'tech-effect-ignored', tech, severity: 'debug', properties: ['hitpoints'] })
    })
  }

  test('administration-wing yields no note, since the Golden Age models it', async ({ request }) => {
    const result = await simulate(request, [research('administration-wing')])
    expect(result.notes.filter((n) => n.step === WING_STEP)).toEqual([])
  })
})
