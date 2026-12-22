import { test, expect } from '@playwright/test'
import { postSimulate } from './helpers'
import { expectValid } from './openapi-schemas'

// next dev compiles the route on its first request, which can take longer than a simulation.
const WARM_UP_TIMEOUT_MS = 60_000

test.describe.configure({ timeout: 60_000 })

const DARK_AGE_ORDER = {
  civ: 'abbasid',
  name: 'Abbasid wood opening',
  start: { rally: 'wood' },
  steps: [
    { action: 'produce', producer: 'capital-town-center', unit: 'villager', count: 4 },
    { action: 'build', building: 'house-of-wisdom', from: 'sheep', then: 'sheep' },
    { action: 'build', building: 'lumber-camp', from: 'wood', then: 'wood' },
  ],
}

test.describe('the simulate API on an Abbasid order', () => {
  test('an Abbasid JSON order simulates on Abbasid data to the end of every step', async ({ request }) => {
    const response = await postSimulate(request, { buildOrder: DARK_AGE_ORDER, inputs: { durationSeconds: 180 } }, WARM_UP_TIMEOUT_MS)
    expect(response.status(), await response.text()).toBe(200)
    const body = await response.json()
    expectValid('SimulationResult', body)
    expect(body.civ).toBe('abbasid')
    expect(body.steps.map((step: { status: string }) => step.status)).toEqual(['completed', 'completed', 'completed'])
  })

  test('a Dark Age wing research step simulates, and its completion advances to the Feudal Age', async ({ request }) => {
    const steps = [...DARK_AGE_ORDER.steps, { action: 'move', count: 2, from: 'wood', to: 'gold' }, { action: 'research', tech: 'military-wing' }]
    const response = await postSimulate(request, { buildOrder: { ...DARK_AGE_ORDER, steps }, inputs: { durationSeconds: 600 } }, WARM_UP_TIMEOUT_MS)
    expect(response.status(), await response.text()).toBe(200)
    const body = await response.json()
    expectValid('SimulationResult', body)
    const done = body.steps[4].completedAt
    expect(body.steps[4].status).toBe('completed')
    expect(body.ages).toEqual([
      { age: 1, reachedAt: 0 },
      { age: 2, reachedAt: done },
    ])
    expect(body.markers.filter((m: { kind: string }) => m.kind === 'age-up')).toEqual([{ kind: 'age-up', label: 'Feudal', at: done }])
  })
})
