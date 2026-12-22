import { expect, type Page } from '@playwright/test'
import { listBuilds } from '../lib/aoe4-build-order/builds'
import type { SimulationResult } from '../lib/aoe4-build-order/model'
import { gatedTest, openPage, postSimulate, showView, waitForRun, WARM_UP_TIMEOUT_MS } from './helpers'

const test = gatedTest('aoe4-abbasid-wing')
test.describe.configure({ timeout: 120_000 })

const ECO_WING = 'Abbasid Eco Wing 2TC'
const DARK_AGE = 'Abbasid Dark Age opening'

const ecoWingBuild = listBuilds().find((b) => b.name === ECO_WING)
const wingStep = ecoWingBuild?.steps.findIndex((s) => s.action === 'research' && s.tech === 'economic-wing') ?? -1

const ageUpMarkers = (page: Page) => page.getByTestId('chart-population').locator('[data-testid="chart-marker"][data-kind="age-up"]')

async function choose(page: Page, label: string): Promise<SimulationResult> {
  const response = await waitForRun(page, () => page.getByTestId('build-order-select').selectOption({ label }))
  expect(response.status()).toBe(200)
  return (await response.json()) as SimulationResult
}

test.beforeAll(async ({ request }) => {
  const response = await postSimulate(request, { buildOrder: ecoWingBuild, inputs: { durationSeconds: 300 } }, WARM_UP_TIMEOUT_MS)
  expect(response.status(), await response.text()).toBe(200)
})

test('choosing the Eco Wing 2TC runs it as Abbasid, marks Feudal on the chart and reads the Economic Wing step as an age-up', async ({ page }) => {
  expect(wingStep).toBeGreaterThanOrEqual(0)
  await openPage(page)
  const result = await choose(page, ECO_WING)
  const feudal = result.ages.find((a) => a.age === 2)
  expect(feudal, 'Feudal age entry').toBeDefined()

  await expect(page.getByTestId('civ-select')).toHaveValue('abbasid')
  await expect(page.getByTestId('chart-population')).toBeVisible()
  await expect(ageUpMarkers(page)).toHaveCount(1)
  await expect(ageUpMarkers(page)).toHaveAttribute('data-at', String(feudal?.reachedAt))

  await showView(page, 'table')
  await expect(page.locator(`[data-testid="step-row"][data-step="${wingStep}"]`)).toHaveAttribute('data-kind', 'age-up')
})

test('choosing the Dark Age opening shows no age marker and no age-up step', async ({ page }) => {
  await openPage(page)
  await choose(page, ECO_WING)
  await expect(ageUpMarkers(page)).toHaveCount(1)

  const result = await choose(page, DARK_AGE)
  expect(result.ages).toEqual([{ age: 1, reachedAt: 0 }])
  await expect(page.getByTestId('chart-population')).toBeVisible()
  await expect(ageUpMarkers(page)).toHaveCount(0)

  await showView(page, 'table')
  await expect(page.locator('[data-testid="step-row"][data-kind="age-up"]')).toHaveCount(0)
})
