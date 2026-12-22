import { test, expect } from '@playwright/test'
import { listBuilds } from '../lib/aoe4-build-order/builds'
import { postSimulate } from './helpers'
import { expectValid } from './openapi-schemas'

// next dev compiles the route on its first request, which can take longer than a simulation.
const WARM_UP_TIMEOUT_MS = 60_000

test.describe.configure({ timeout: 60_000 })

const SHIPPED = listBuilds().filter((build) => build.civ === 'abbasid')
const ABBASID_BUILD = SHIPPED[0]

test.describe('the shipped Abbasid build through the simulate API', () => {
  test('exactly one Abbasid build is shipped, after every English build', () => {
    expect(SHIPPED).toHaveLength(1)
    expect(listBuilds().at(-1)).toBe(ABBASID_BUILD)
  })

  for (const autoHouses of [true, false]) {
    test(`simulates to 150 s with autoHouses ${autoHouses ? 'on' : 'off'}: no stuck step, House of Wisdom built, age unchanged`, async ({ request }) => {
      const response = await postSimulate(request, { buildOrder: ABBASID_BUILD, inputs: { durationSeconds: 150, autoHouses } }, WARM_UP_TIMEOUT_MS)
      expect(response.status(), await response.text()).toBe(200)
      const body = await response.json()
      expectValid('SimulationResult', body)
      expect(body.civ).toBe('abbasid')

      const index = ABBASID_BUILD.steps.findIndex((s) => s.action === 'build' && s.building === 'house-of-wisdom')
      expect(index).toBeGreaterThanOrEqual(0)
      expect(body.steps[index].status).toBe('completed')
      expect(body.steps[index].completedAt).toBeLessThanOrEqual(150)
      expect(body.steps.filter((s: { status: string }) => s.status === 'waiting')).toEqual([])
      expect(body.warnings.filter((w: { code: string }) => w.code === 'step-stuck')).toEqual([])
      expect(body.ages).toEqual([{ age: 1, reachedAt: 0 }])
    })
  }

  test('the same build named english is rejected for its Abbasid-only building', async ({ request }) => {
    const response = await postSimulate(request, { buildOrder: { ...ABBASID_BUILD, civ: 'english' } }, WARM_UP_TIMEOUT_MS)
    expect(response.status()).toBe(400)
    const body = await response.json()
    expect(body.issues).toContainEqual(expect.objectContaining({ code: 'unknown-id', message: expect.stringContaining('house-of-wisdom') }))
  })
})
