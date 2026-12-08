import { test, expect, type Request } from '@playwright/test'
import type { SimulationResult } from '../lib/aoe4-build-order/model'
import { listBuilds } from '../lib/aoe4-build-order/builds'
import { formatBuildOrderText } from '../lib/aoe4-build-order/parse-text'
import { SIMULATE_PATH, openPage, waitForRun } from './helpers'

test.describe.configure({ timeout: 90_000 })

const KNIGHT_LONGBOW = "ENG Knight/Longbow (King's Palace)"
const PIN_KEY = 'aoe4-build-order.pinned-run'
const OTHER_BUILD = 'ENG 1TC'
const textOf = (name: string) => {
  const build = listBuilds().find((b) => b.name === name)
  if (build === undefined) throw new Error(`no build named ${name}`)
  return formatBuildOrderText(build)
}

const OLD_PIN = JSON.stringify({ version: 1, name: OTHER_BUILD, text: textOf(OTHER_BUILD), durationSeconds: 900 })

test.describe('AoE4 build order M4 flow', () => {
  test('both panels, info list, and inline error with suggestion', async ({ page }) => {
    await openPage(page)
    await expect(page.getByTestId('panel-build')).toBeVisible()
    await expect(page.getByTestId('panel-results')).toBeVisible()

    const response = await waitForRun(page, async () => {
      await page.getByTestId('duration-seconds').fill('1800')
      await page.getByTestId('build-order-select').selectOption({ label: KNIGHT_LONGBOW })
    })
    const result = (await response.json()) as SimulationResult

    const goldRunOuts = [...result.warnings, ...result.notes]
      .filter((m) => m.severity === 'info' && m.code === 'node-depleted' && /^gold(#2)? ran out/.test(m.message))
      .map((m) => m.message)
    expect(goldRunOuts.length).toBeGreaterThanOrEqual(2)
    await expect(page.getByTestId('simulation-notes-list')).toHaveCount(0)
    await page.getByTestId('simulation-notes-toggle').click()
    const depleted = page
      .getByTestId('simulation-notes-list')
      .locator('[data-testid="simulation-message"][data-code="node-depleted"]')
      .filter({ hasText: /^gold(#2)? ran out/ })
    await expect(depleted).toHaveText(goldRunOuts)
    await expect(page.getByTestId('simulation-warnings').getByTestId('simulation-message').filter({ hasText: /^gold/ })).toHaveCount(0)

    const posted: string[] = []
    const onRequest = (r: Request) => {
      if (r.url().endsWith(SIMULATE_PATH) && r.method() === 'POST') posted.push(r.url())
    }
    page.on('request', onRequest)
    try {
      await page.getByTestId('build-order-text').fill('start -> sheep\nproduce knigt from stable')
      const issue = page.getByTestId('build-order-issue')
      await expect(page.getByTestId('build-order-issues')).toBeVisible()
      await expect(issue).toHaveCount(1)
      await expect(issue).toContainText('knigt')
      await expect(issue.getByTestId('build-order-issue-suggestion')).toHaveText('Did you mean knight?')
      await expect(page.locator('[data-testid="build-order-line-number"][data-line="2"]')).toHaveAttribute('data-error', 'true')
      await expect(page.getByTestId('chart-units-produced')).toBeVisible()
      await expect(page.getByTestId('auto-run-status')).toHaveAttribute('data-status', 'invalid')
      await expect
        .poll(() => page.getByTestId('results-last-good').evaluate((el) => Number(getComputedStyle(el).opacity)))
        .toBeLessThanOrEqual(0.5)
      expect(posted).toEqual([])
    } finally {
      page.off('request', onRequest)
    }

    page.once('dialog', (dialog) => dialog.accept())
    await page.getByTestId('build-order-select').selectOption({ label: OTHER_BUILD })
    await page.getByTestId('build-order-select').selectOption({ label: KNIGHT_LONGBOW })
    await expect(page.getByTestId('build-order-text')).toHaveValue(textOf(KNIGHT_LONGBOW))
    await expect(page.getByTestId('auto-run-status')).toHaveAttribute('data-status', 'current')
  })

  test('a value stored under the old pin key is neither run nor shown, and stays in storage', async ({ page }) => {
    await page.addInitScript(([key, value]) => window.localStorage.setItem(key, value), [PIN_KEY, OLD_PIN])
    const posted: Request[] = []
    page.on('request', (r) => {
      if (r.url().endsWith(SIMULATE_PATH) && r.method() === 'POST') posted.push(r)
    })
    await openPage(page)
    await page.waitForTimeout(1000)
    expect(posted).toHaveLength(1)
    expect(posted[0].postDataJSON()?.inputs?.durationSeconds).toBe(1200)
    await expect(page.getByTestId('compare-key-numbers')).toBeVisible()
    await expect(page.getByTestId('compare-key-numbers').locator('th')).toHaveCount(2)
    await expect(page.getByTestId('pinned-label')).toHaveCount(0)
    expect(await page.evaluate((key) => window.localStorage.getItem(key), PIN_KEY)).toBe(OLD_PIN)
  })
})
