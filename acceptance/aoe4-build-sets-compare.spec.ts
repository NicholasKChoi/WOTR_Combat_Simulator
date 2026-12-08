import { expect, type Page } from '@playwright/test'
import knightLongbow from '../data/aoe4-build-order/builds/english-knight-longbow.json'
import { formatMinSec } from '../lib/aoe4-build-order/format-time'
import type { SimulationResult } from '../lib/aoe4-build-order/model'
import {
  INVALID_PASTE,
  SIMULATE_PATH,
  WARM_UP_TIMEOUT_MS,
  WIDE_VIEWPORT,
  bodyDuration,
  createNamedFixture,
  createSetAs,
  createSetFixture,
  expectFlySyntaxIssue,
  expectInvalidNoRun,
  expectedCompareKeys,
  gatedTest,
  holdNextSimulate,
  openBuildSetLink,
  openPage,
  setMemberBody,
  simulateOk,
  uniqueClient,
  waitForRun,
  type SetFixture,
} from './helpers'

const test = gatedTest('aoe4-build-sets-compare')
test.describe.configure({ timeout: 120_000 })

const POPULATION = 'chart-population'
const FIRST = setMemberBody('Compare first', 300, 2)
const SECOND = setMemberBody('Compare second', 420, 5)

const LONG_NAME = 'Compare long'
const SHORT_NAME = 'Compare short'
const LONG_SECONDS = 1200
const SHORT_SECONDS = 700
const EXTRA_VILLAGERS = Array.from({ length: 8 }, () => ({ action: 'produce', producer: 'capital-town-center', unit: 'villager' }))
const LONG = { durationSeconds: LONG_SECONDS, buildOrder: { ...knightLongbow, name: LONG_NAME } }
const SHORT = { durationSeconds: SHORT_SECONDS, buildOrder: { ...knightLongbow, name: SHORT_NAME, steps: [...EXTRA_VILLAGERS, ...knightLongbow.steps] } }
const MISSING_ID = 'MMMMMMMMMMMMMMMMMMMMMM'

let twoMembers: SetFixture
let oneMember: SetFixture
let longResult: SimulationResult
let shortResult: SimulationResult
let tableSet: SetFixture
let gapSetId: string

test.beforeAll(async ({ request }) => {
  const client = uniqueClient('aoe4-build-sets-compare-fixture')
  twoMembers = await createSetFixture(request, [FIRST, SECOND], client)
  oneMember = await createSetFixture(request, [FIRST], client)
  tableSet = await createSetFixture(request, [LONG, SHORT], client)
  const first = await createNamedFixture(request, LONG, client)
  gapSetId = (await createSetAs(request, [first.id, MISSING_ID], client)).id
  longResult = await simulateOk<SimulationResult>(request, LONG.buildOrder, LONG_SECONDS, WARM_UP_TIMEOUT_MS)
  shortResult = await simulateOk<SimulationResult>(request, SHORT.buildOrder, SHORT_SECONDS, WARM_UP_TIMEOUT_MS)
})

const lines = (page: Page, key: string) => page.getByTestId(POPULATION).locator(`path[data-series="${key}"]`)
const member = (page: Page, position: number) => page.locator(`[data-testid="set-member"][data-position="${position}"]`)

async function expectBothDrawn(page: Page) {
  await expect(lines(page, 'population')).toHaveCount(1)
  await expect(lines(page, 'm2:population')).toHaveCount(1)
}

test('a two-member set draws a run-keyed line beside the bare-key line and a run legend item per member', async ({ page }) => {
  await openBuildSetLink(page, twoMembers.setId)
  await expectBothDrawn(page)
  const legend = page.getByTestId(POPULATION).getByTestId('chart-run-legend-item')
  await expect(legend).toHaveText(['1. Compare first', '2. Compare second'])
})

test('a one-member set draws bare keys and no run legend', async ({ page }) => {
  await openBuildSetLink(page, oneMember.setId)
  await expect(lines(page, 'population')).toHaveCount(1)
  await expect(page.getByTestId('chart-run-legend')).toHaveCount(0)
})

test('switching the active member keeps both members drawn', async ({ page }) => {
  await openBuildSetLink(page, twoMembers.setId)
  await expectBothDrawn(page)
  await member(page, 2).click()
  await expect(member(page, 2)).toHaveAttribute('aria-pressed', 'true')
  await expectBothDrawn(page)
})

test('switching to a member whose run is held draws nothing for it until its run lands, then both members', async ({ page }) => {
  const release = await holdNextSimulate(page, SECOND.durationSeconds)
  await openBuildSetLink(page, twoMembers.setId)
  await expect(lines(page, 'population')).toHaveCount(1)

  await member(page, 2).click()
  await expect(member(page, 2)).toHaveAttribute('aria-pressed', 'true')
  await page.waitForTimeout(500)
  await expect(lines(page, 'm2:population')).toHaveCount(0)
  release()
  await expectBothDrawn(page)
})

const TABLE = 'compare-key-numbers'
const headers = (page: Page) => page.getByTestId(TABLE).locator('th')

interface TableReading {
  headers: string[]
  rows: { key: string; cells: { position: string | null; text: string; best: string | null; success: boolean }[] }[]
}

const readTable = (page: Page): Promise<TableReading> =>
  page.getByTestId(TABLE).evaluate((table) => ({
    headers: [...table.querySelectorAll('th')].map((th) => th.textContent ?? ''),
    rows: [...table.querySelectorAll('[data-testid="compare-row"]')].map((row) => ({
      key: row.getAttribute('data-key') ?? '',
      cells: [...row.querySelectorAll('[data-testid="compare-cell"]')].map((cell) => ({
        position: cell.getAttribute('data-position'),
        text: cell.textContent ?? '',
        best: cell.getAttribute('data-best'),
        success: cell.classList.contains('text-success'),
      })),
    })),
  }))

function valueOf(result: SimulationResult, key: string): number | null {
  if (key === 'pop-cap') return result.populationCapReachedAt
  if (key.startsWith('age-')) return result.ages.find((entry) => `age-${entry.age}` === key)?.reachedAt ?? null
  const i = result.times.indexOf(Number(key.slice('military-'.length)))
  return i < 0 ? null : result.spent.military[i]
}

function textOf(result: SimulationResult, key: string): string {
  const value = valueOf(result, key)
  if (value === null) return key.startsWith('military-') ? `run ends at ${formatMinSec(result.durationSeconds)}` : 'not reached'
  return key.startsWith('military-') ? String(Math.round(value)) : formatMinSec(value)
}

function bestPositions(results: SimulationResult[], key: string): string[] {
  const values = results.map((result, i) => ({ position: String(i + 1), value: valueOf(result, key) })).filter((entry) => entry.value !== null)
  if (values.length < 2) return []
  const nums = values.map((entry) => entry.value as number)
  const best = key.startsWith('military-') ? Math.max(...nums) : Math.min(...nums)
  return values.filter((entry) => entry.value === best).map((entry) => entry.position)
}

async function expectTable(page: Page, results: SimulationResult[], editing: number | null) {
  const names = [LONG_NAME, SHORT_NAME]
  await expect
    .poll(async () => (await readTable(page)).headers, { message: 'headers' })
    .toEqual(['Key number', ...names.map((name, i) => `${i + 1}. ${name}${editing === i + 1 ? ' (editing)' : ''}`)])
  await expect(page.getByTestId('compare-row').first().getByTestId('compare-cell')).toHaveCount(results.length)
  await expect
    .poll(async () => {
      const table = await readTable(page)
      return table.rows.map((row) => ({
        key: row.key,
        texts: row.cells.map((cell) => cell.text),
        best: row.cells.filter((cell) => cell.best === 'true').map((cell) => cell.position),
        success: row.cells.filter((cell) => cell.success).map((cell) => cell.position),
      }))
    })
    .toEqual(
      expectedCompareKeys(results).map((key) => {
        const best = bestPositions(results, key)
        return { key, texts: results.map((result) => textOf(result, key)), best, success: best }
      }),
    )
}

test.describe('the key results table for a set', () => {
  test('lists a column per member with (editing) on the active one, each cell that run\'s number, and best marks the rule picks', async ({ page }) => {
    await openBuildSetLink(page, tableSet.setId)
    const results = [longResult, shortResult]
    await expectTable(page, results, 1)

    const keys = expectedCompareKeys(results)
    expect(keys.filter((key) => key.startsWith('military-')), 'the short run still has a military row in common').toContain('military-600')
    expect(keys.some((key) => bestPositions(results, key).length === 1), 'a row has a single best member').toBe(true)
    expect(keys.some((key) => !bestPositions(results, key).includes('1') || !bestPositions(results, key).includes('2')), 'a row has a member that is not best').toBe(true)
    expect(valueOf(shortResult, 'military-1200'), 'the short run ends before 20 min').toBeNull()
    expect(valueOf(longResult, 'military-1200'), 'the long run reaches 20 min').not.toBeNull()
    await expect(page.locator('[data-testid="compare-row"][data-key="military-1200"] [data-position="2"]')).toHaveText(`run ends at ${formatMinSec(SHORT_SECONDS)}`)
  })

  test('moves (editing) with a member switch and keeps each column its own member run', async ({ page }) => {
    await openBuildSetLink(page, tableSet.setId)
    await expectTable(page, [longResult, shortResult], 1)
    await page.locator('[data-testid="set-member"][data-position="2"]').click()
    await expect(page.locator('[data-testid="set-member"][data-position="2"]')).toHaveAttribute('aria-pressed', 'true')
    await expectTable(page, [longResult, shortResult], 2)
  })

  test('reads … for a non-active member whose run is held, then its numbers', async ({ page }) => {
    const release = await holdNextSimulate(page, SHORT_SECONDS)
    await openBuildSetLink(page, tableSet.setId)
    const second = page.locator('[data-testid="compare-cell"][data-position="2"]')
    await expect(headers(page)).toHaveText(['Key number', `1. ${LONG_NAME} (editing)`, `2. ${SHORT_NAME}`])
    await expect(second.first()).toHaveText('…')
    await expect(second).toHaveText(Array.from({ length: await second.count() }, () => '…'))
    release()
    await expectTable(page, [longResult, shortResult], 1)
  })

  test('reads unavailable for a member with no record while the others compare', async ({ page }) => {
    await openBuildSetLink(page, gapSetId)
    await expect(headers(page).nth(2)).toHaveText('2. unavailable')
    const second = page.locator('[data-testid="compare-cell"][data-position="2"]')
    await expect(second.first()).toHaveText('unavailable')
    await expect(page.locator('[data-testid="compare-cell"][data-position="1"]').first()).not.toHaveText('unavailable')
    await expect(page.locator('[data-testid="compare-cell"][data-best]')).toHaveCount(0)
  })

  test('reads could not run for a non-active member whose simulate reply is a 400', async ({ page }) => {
    await page.route(`**${SIMULATE_PATH}`, (route) => {
      const request = route.request()
      if (request.method() !== 'POST' || bodyDuration(request) !== SHORT_SECONDS) return route.fallback()
      return route.fulfill({ status: 400, contentType: 'application/json', body: JSON.stringify({ error: 'bad', issues: [{ code: 'syntax', message: 'nope' }] }) })
    })
    await openBuildSetLink(page, tableSet.setId)
    const second = page.locator('[data-testid="compare-cell"][data-position="2"]')
    await expect(second.first()).toHaveText('could not run')
    await expect(page.locator('[data-testid="compare-cell"][data-position="1"]').first()).not.toHaveText('could not run')
    await expect(page.locator('[data-testid="compare-cell"][data-best]')).toHaveCount(0)
  })
})

test.describe('the key results table without a set', () => {
  test('shows one column for the shown run with no best mark and no (editing), once the first result lands', async ({ page }) => {
    const release = await holdNextSimulate(page)
    await page.goto('/apps/aoe4-build-order')
    await expect(page.getByTestId('compare-heading')).toBeVisible()
    await expect(page.getByTestId(TABLE)).toHaveCount(0)
    release()
    await expect(page.getByTestId(TABLE)).toBeVisible()
    await expect(headers(page)).toHaveCount(2)
    await expect(headers(page).nth(1)).toHaveText(/^1\. \S/)
    await expect(headers(page).nth(1)).not.toContainText('(editing)')
    await expect(page.locator('[data-testid="compare-cell"][data-best]')).toHaveCount(0)
    await expect(page.locator('[data-testid="compare-cell"][data-position="2"]')).toHaveCount(0)
  })

  test('keeps the last numbers at full opacity while the text is invalid', async ({ page }) => {
    await openPage(page)
    const before = await readTable(page)
    await page.getByTestId('build-order-text').fill(INVALID_PASTE)
    await expectFlySyntaxIssue(page)
    await expectInvalidNoRun(page)
    await expect(page.getByTestId(TABLE)).toBeVisible()
    expect(await readTable(page)).toEqual(before)
    const opacity = await page.getByTestId('compare-panel').evaluate((el) => {
      let product = 1
      for (let node: Element | null = el; node !== null; node = node.parentElement) product *= Number(getComputedStyle(node).opacity)
      return product
    })
    expect(opacity).toBe(1)
  })

  test('shows compare-empty when every row is blank', async ({ page }) => {
    await openPage(page)
    await waitForRun(page, async () => {
      await page.getByTestId('build-order-text').fill('start -> sheep')
      await page.getByTestId('duration-seconds').fill('300')
    })
    await expect(page.getByTestId('compare-empty')).toHaveText('Nothing to compare yet')
    await expect(page.getByTestId('compare-row')).toHaveCount(0)
    await expect(page.getByTestId('compare-scroll')).toHaveCount(0)
  })

  test('sits in a scroll wrapper and fits its box at 1800 px wide', async ({ page }) => {
    await page.setViewportSize(WIDE_VIEWPORT)
    await openPage(page)
    await expect(page.getByTestId('compare-scroll').getByTestId(TABLE)).toBeVisible()
    await expect(page.getByTestId('compare-scroll')).toHaveCSS('overflow-x', 'auto')
    await expect.poll(() => page.getByTestId('compare-scroll').evaluate((el) => el.scrollWidth <= el.clientWidth)).toBe(true)
  })
})

test.describe('the pin is gone', () => {
  for (const [label, open] of [
    ['with no set', (page: Page) => openPage(page)],
    ['with a set', (page: Page) => openBuildSetLink(page, tableSet.setId)],
  ] as const) {
    test(`renders no pin control or label ${label}`, async ({ page }) => {
      await open(page)
      await expect(page.getByTestId(TABLE)).toBeVisible()
      for (const id of ['pin-run', 'unpin-run', 'pinned-label']) await expect(page.getByTestId(id)).toHaveCount(0)
    })
  }
})
