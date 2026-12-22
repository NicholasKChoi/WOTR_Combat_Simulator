import { test, expect } from '@playwright/test'
import { postSimulate, WARM_UP_TIMEOUT_MS } from './helpers'
import { expectValid } from './openapi-schemas'

test.describe.configure({ timeout: 60_000 })

const STEPS = [{ action: 'produce', producer: 'capital-town-center', unit: 'villager', count: 2 }]

function order(civ: string, patch: Record<string, unknown>) {
  return { civ, name: 'no boar', start: { rally: 'wood' }, steps: STEPS, ...patch }
}

async function issuesOf(response: Awaited<ReturnType<typeof postSimulate>>) {
  const body = await response.json()
  expectValid('SimulateError', body)
  return body.issues as { code: string; message: string; step?: number }[]
}

test.describe('the simulate API on an order that names boar', () => {
  const positions: [string, Record<string, unknown>][] = [
    ['start.rally', { start: { rally: 'boar' } }],
    ['a start.villagers key with a count', { start: { rally: 'wood', villagers: { wood: 5, boar: 1 } } }],
    ['a rally step to', { steps: [{ action: 'rally', producer: 'capital-town-center', to: 'boar' }] }],
    ['a move step to', { steps: [{ action: 'move', count: 1, from: 'wood', to: 'boar' }] }],
    ['a move step from', { steps: [{ action: 'move', count: 1, from: 'boar', to: 'wood' }] }],
    ['a build step then', { steps: [{ action: 'build', building: 'house', from: 'wood', then: 'boar' }] }],
  ]

  for (const [name, patch] of positions) test(`answers an Abbasid boar in ${name} with 400 and one unavailable-node issue`, async ({ request }) => {
    const response = await postSimulate(request, { buildOrder: order('abbasid', patch) }, WARM_UP_TIMEOUT_MS)
    expect(response.status()).toBe(400)
    const issues = await issuesOf(response)
    expect(issues).toHaveLength(1)
    expect(issues[0].code).toBe('unavailable-node')
    expect(issues[0].message).toContain('Abbasid')
    expect(issues[0].message).toContain('boar')
  })

  for (const [name, patch] of positions) test(`simulates the same order with civ english in ${name}`, async ({ request }) => {
    const response = await postSimulate(request, { buildOrder: order('english', patch) }, WARM_UP_TIMEOUT_MS)
    expect(response.status(), await response.text()).toBe(200)
  })

  test('accepts an Abbasid boar count of 0 and a boar node amount', async ({ request }) => {
    const buildOrder = order('abbasid', { start: { rally: 'wood', villagers: { wood: 6, boar: 0 } } })
    const response = await postSimulate(request, { buildOrder, inputs: { nodeAmounts: { boar: 500 } } }, WARM_UP_TIMEOUT_MS)
    expect(response.status(), await response.text()).toBe(200)
  })

  test('keeps the invalid issue for a malformed boar reference on Abbasid', async ({ request }) => {
    const response = await postSimulate(request, { buildOrder: order('abbasid', { start: { rally: 'boar#2' } }) }, WARM_UP_TIMEOUT_MS)
    expect(response.status()).toBe(400)
    expect((await issuesOf(response)).map((issue) => issue.code)).toEqual(['invalid'])
  })

  test('suggests boar for a near-miss on English and not on Abbasid', async ({ request }) => {
    const suggestion = async (civ: string) => {
      const response = await postSimulate(request, { buildOrder: order(civ, { start: { rally: 'boarr' } }) }, WARM_UP_TIMEOUT_MS)
      expect(response.status()).toBe(400)
      return ((await response.json()).issues as { suggestion?: string }[])[0].suggestion
    }
    expect(await suggestion('english')).toBe('boar')
    expect(await suggestion('abbasid')).not.toBe('boar')
  })
})
