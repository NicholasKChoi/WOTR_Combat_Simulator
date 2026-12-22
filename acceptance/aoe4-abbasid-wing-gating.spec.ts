import { test, expect, type APIRequestContext } from '@playwright/test'
import { INFINITE_NODES, postSimulate } from './helpers'
import { expectValid } from './openapi-schemas'

// next dev compiles the route on its first request, which can take longer than a simulation.
const WARM_UP_TIMEOUT_MS = 60_000

test.describe.configure({ timeout: 60_000 })

type Step = Record<string, unknown>
type WaitDetail = { kind: string; tech?: { baseId: string; name: string } }
type StepResult = {
  status: string
  startedAt: number | null
  completedAt: number | null
  waitingOn?: string
  waitingFor?: WaitDetail
  waitDetails: { detail: WaitDetail; seconds: number }[]
  waitBreakdown?: Record<string, number>
}
type Result = { steps: StepResult[]; warnings: { code: string; step: number }[] }

// Gold and wood workers pay for the House of Wisdom and the wings.
const MOVES: [number, string][] = [[20, 'gold'], [40, 'wood'], [60, 'gold']]
const OPENING: Step[] = [
  { action: 'produce', producer: 'capital-town-center', unit: 'villager', count: 150 },
  { action: 'build', building: 'house-of-wisdom', from: 'wood', then: 'wood' },
  ...MOVES.map(([count, to]): Step => ({ trigger: { kind: 'villagers', count }, action: 'move', count: 14, from: 'sheep', to })),
]
const FIRST_WING_STEP = OPENING.length
const DURATION_SECONDS = 3600

const research = (tech: string): Step => ({ action: 'research', tech })
const militaryWing = { baseId: 'military-wing', name: 'Military Wing' }

async function simulate(request: APIRequestContext, steps: Step[]): Promise<Result> {
  const buildOrder = { civ: 'abbasid', name: 'Gating', start: { villagers: { sheep: 3, wood: 3 }, rally: 'sheep' }, steps: [...OPENING, ...steps] }
  const response = await postSimulate(request, { buildOrder, inputs: { durationSeconds: DURATION_SECONDS, nodeAmounts: INFINITE_NODES } }, WARM_UP_TIMEOUT_MS)
  expect(response.status(), await response.text()).toBe(200)
  const body = await response.json()
  expectValid('SimulationResult', body)
  return body
}

test.describe('an Abbasid tech behind an unresearched wing over the simulate API', () => {
  test('boot-camp in the Feudal Age without the Military Wing waits on a research detail naming the wing for the whole horizon', async ({ request }) => {
    const result = await simulate(request, [research('economic-wing'), research('boot-camp')])
    const economic = result.steps[FIRST_WING_STEP]
    const bootCamp = result.steps[FIRST_WING_STEP + 1]
    expect(economic.status).toBe('completed')
    expect(economic.completedAt).toBeGreaterThan(0)
    expect(bootCamp).toMatchObject({ status: 'waiting', startedAt: null, waitingOn: 'prerequisite', waitingFor: { kind: 'research', tech: militaryWing } })
    const waits = bootCamp.waitDetails.filter((w) => w.detail.kind === 'research')
    expect(waits).toEqual([{ detail: { kind: 'research', tech: militaryWing }, seconds: DURATION_SECONDS - (economic.completedAt as number) }])
    expect(bootCamp.waitBreakdown?.prerequisite).toBe(bootCamp.waitDetails.reduce((sum, w) => sum + w.seconds, 0))
  })

  test('boot-camp behind a Military Wing in research waits on the wing only until it completes, then starts', async ({ request }) => {
    const result = await simulate(request, [research('economic-wing'), research('military-wing'), research('boot-camp')])
    const wing = result.steps[FIRST_WING_STEP + 1]
    const bootCamp = result.steps[FIRST_WING_STEP + 2]
    expect(wing.status).toBe('completed')
    expect(bootCamp.status).toBe('completed')
    expect(bootCamp.waitDetails.filter((w) => w.detail.kind === 'research')).toEqual([
      { detail: { kind: 'research', tech: militaryWing }, seconds: (wing.completedAt as number) - (wing.startedAt as number) },
    ])
  })
})
