import { test, expect, type Page } from '@playwright/test'
import type { SimulationResult } from '../lib/aoe4-build-order/model'
import { CHART_IDS, WIDE_VIEWPORT, openPage, waitForRun } from './helpers'

const UNITS = 'chart-units-produced'
const POPULATION = 'chart-population'
const PLAIN_PASTE = 'start 4 sheep 2 wood -> sheep'
const BARRACKS_PASTE = ['start 6 sheep -> sheep', '@1:00 build barracks with 1 from sheep'].join('\n')
const DRAWN_RUN_SELECTORS = [
  '[data-testid^="chart-pinned"]',
  '[data-testid="chart-run-legend"]',
  '[data-testid="chart-run-marker"]',
  '[data-testid="chart-run-upgrade-dot"]',
  '[data-testid="chart-run-upgrade-tier"]',
  'path[data-series*=":"]',
]

test.use({ viewport: WIDE_VIEWPORT })

async function runOk(page: Page, text: string): Promise<SimulationResult> {
  const response = await waitForRun(page, () => page.getByTestId('build-order-text').fill(text))
  expect(response.status()).toBe(200)
  return (await response.json()) as SimulationResult
}

test.describe('AoE4 charts draw one run', () => {
  test('a pin fills the compare table and adds nothing to any chart, and the run marks stay position 1', async ({ page }) => {
    await openPage(page)
    const pinned = await runOk(page, BARRACKS_PASTE)
    expect(pinned.productionBuildings.some((b) => b.baseId === 'barracks')).toBe(true)
    await page.getByTestId('pin-run').click()
    const current = await runOk(page, PLAIN_PASTE)
    expect(current.productionBuildings.some((b) => b.baseId === 'barracks')).toBe(false)
    expect(current.populationCapReachedAt, 'the plain build never reaches the population cap').toBeNull()
    expect(pinned.populationCapReachedAt, 'the pinned build never reaches the population cap').toBeNull()

    await expect(page.getByTestId('compare-key-numbers')).toBeVisible()
    await page.getByTestId(UNITS).locator('[data-testid="chart-view-option"][data-view="buildings"]').click()
    await expect(page.getByTestId(UNITS).locator('path[data-series="capital-town-center"]')).toHaveCount(1)
    await expect(page.getByTestId(UNITS).locator('path[data-series="barracks"]')).toHaveCount(0)

    for (const id of CHART_IDS) {
      for (const selector of DRAWN_RUN_SELECTORS) await expect(page.getByTestId(id).locator(selector), `${id} ${selector}`).toHaveCount(0)
      await expect(page.getByTestId(id).locator('path[data-series]:not([stroke-dasharray=""])[stroke-dasharray]'), `${id} dashed lines`).toHaveCount(0)
    }
  })

  test('the shown run keeps its one undashed population cap mark with data-run 1, and a pinned run that reached the cap adds none', async ({ page }) => {
    const first = await waitForRun(page, () => openPage(page))
    const defaultRun = (await first.json()) as SimulationResult
    expect(defaultRun.populationCapReachedAt, 'the default build reaches the population cap').not.toBeNull()
    const marks = page.getByTestId(POPULATION).getByTestId('chart-time-mark')
    await expect(marks).toHaveCount(1)
    await expect(marks).toHaveAttribute('data-run', '1')
    await expect(marks).not.toHaveAttribute('stroke-dasharray', /\S/)

    await page.getByTestId('pin-run').click()
    const plain = await runOk(page, PLAIN_PASTE)
    expect(plain.populationCapReachedAt, 'the plain build never reaches the population cap').toBeNull()
    await expect(page.getByTestId('compare-key-numbers')).toBeVisible()
    await expect(marks).toHaveCount(0)
  })
})
