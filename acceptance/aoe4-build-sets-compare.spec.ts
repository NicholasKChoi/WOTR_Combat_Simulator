import { expect, type Page } from '@playwright/test'
import knightLongbow from '../data/aoe4-build-order/builds/english-knight-longbow.json'
import { formatMinSec } from '../lib/aoe4-build-order/format-time'
import type { SimulationResult } from '../lib/aoe4-build-order/model'
import {
  CHART_IDS,
  INVALID_PASTE,
  RESOURCE_CHARTS,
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
  hexToRgb,
  holdNextSimulate,
  openBuildSetLink,
  openPage,
  plotPoint,
  readLayout,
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
    const results = [longResult, shortResult]
    const keys = expectedCompareKeys(results)
    expect(valueOf(shortResult, 'military-600'), 'the short run has a 10 min military value').not.toBeNull()
    expect(keys.some((key) => bestPositions(results, key).length === 1), 'a row has a single best member').toBe(true)
    expect(valueOf(shortResult, 'military-1200'), 'the short run ends before 20 min').toBeNull()
    expect(valueOf(longResult, 'military-1200'), 'the long run reaches 20 min').not.toBeNull()

    await openBuildSetLink(page, tableSet.setId)
    await expectTable(page, results, 1)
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
    await expect(page.locator('[data-testid="compare-cell"][data-position="1"]').first()).toHaveText(/^\d+$/)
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
    await expect(page.locator('[data-testid="compare-cell"][data-position="1"]').first()).toHaveText(/^\d+$/)
    await expect(page.locator('[data-testid="compare-cell"][data-best]')).toHaveCount(0)
  })
})

test.describe('the key results table without a set', () => {
  test('shows one column for the shown run with no best mark and no (editing), once the first result lands', async ({ page }) => {
    const release = await holdNextSimulate(page)
    await page.goto('/apps/aoe4-build-order')
    await expect(page.getByTestId('compare-heading')).toBeVisible()
    await expect(page.getByTestId(TABLE)).toHaveCount(0)
    await expect(page.getByTestId('compare-empty')).toHaveCount(0)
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

const UNITS = 'chart-units-produced'
const MEMBER_NAMES = ['Lines first', 'Lines second', 'Lines third']
const MEMBER_SECONDS = [600, 1200, 900]
const VILLAGERS = [2, 5, 8]
const KEY_COLUMNS = [
  { chart: RESOURCE_CHARTS[0], key: 'food' },
  { chart: RESOURCE_CHARTS[1], key: 'food' },
  { chart: RESOURCE_CHARTS[2], key: 'food' },
  { chart: UNITS, key: 'villager' },
]

const plainMember = (name: string) => setMemberBody(name, 600, 2)
const knightMember = (name: string) => ({ durationSeconds: 600, buildOrder: { ...knightLongbow, name } })
const runKeysOf = (key: string) => [key, `m2:${key}`, `m3:${key}`]
const drawn = (page: Page, id: string, key: string) => page.getByTestId(id).locator(`path[data-series="${key}"]`)
const seriesItems = (page: Page, id: string) => page.getByTestId(id).getByTestId('chart-series-legend-item')
const collapse = (page: Page, id: string) => page.getByTestId(id).getByTestId('chart-collapse')

let styled: SetFixture
let laterOnly: Record<2 | 3, SetFixture>

test.beforeAll(async ({ request }) => {
  const client = uniqueClient('aoe4-build-sets-lines-fixture')
  styled = await createSetFixture(request, MEMBER_NAMES.map((name, i) => setMemberBody(name, MEMBER_SECONDS[i], VILLAGERS[i])), client)
  laterOnly = {
    2: await createSetFixture(request, [plainMember('Only first'), knightMember('Only second'), plainMember('Only third')], client),
    3: await createSetFixture(request, [plainMember('Only first'), plainMember('Only second'), knightMember('Only third')], client),
  }
})

async function hoveredNames(page: Page, id: string): Promise<string[]> {
  let names: string[] = []
  await expect(async () => {
    const point = await plotPoint(page, id, 0.15)
    await page.mouse.move(point.x - 3, point.y)
    await page.mouse.move(point.x, point.y)
    const tooltip = page.getByTestId(id).locator('.recharts-tooltip-wrapper')
    await expect(tooltip).toBeVisible()
    names = await tooltip.locator('.recharts-tooltip-item-name').allTextContents()
    expect(names.length).toBeGreaterThan(0)
  }).toPass()
  return names
}

test.describe('the lines and legends of a set', () => {
  test('a key every member has is solid for the bare line, 6 4 for m2: and 2 3 for m3:, in one stroke, in every resource chart and the Units chart', async ({ page }) => {
    await openBuildSetLink(page, styled.setId)
    for (const { chart, key } of KEY_COLUMNS) {
      const [first, second, third] = runKeysOf(key).map((dataKey) => drawn(page, chart, dataKey))
      for (const line of [first, second, third]) await expect(line, `${chart} ${key}`).toHaveCount(1)
      expect(await first.getAttribute('stroke-dasharray'), `${chart} bare line`).toBeNull()
      await expect(second).toHaveAttribute('stroke-dasharray', '6 4')
      await expect(third).toHaveAttribute('stroke-dasharray', '2 3')
      const stroke = await first.getAttribute('stroke')
      expect(stroke, `${chart} stroke`).toMatch(/^#[0-9a-f]{6}$/i)
      expect(await second.getAttribute('stroke')).toBe(stroke)
      expect(await third.getAttribute('stroke')).toBe(stroke)
    }
  })

  test('every chart lists a key once with a bare key, and an item hides and restores that key in all three members and no other key', async ({ page }) => {
    await openBuildSetLink(page, styled.setId)
    for (const id of CHART_IDS) {
      const keys = await seriesItems(page, id).evaluateAll((els) => els.map((el) => el.getAttribute('data-series') ?? ''))
      expect(keys.length, id).toBeGreaterThan(0)
      expect(new Set(keys).size, `${id} lists each key once`).toBe(keys.length)
      expect(keys.filter((key) => /^m[23]:/.test(key)), `${id} has no run-keyed item`).toEqual([])
    }
    for (const id of RESOURCE_CHARTS) {
      const keys = await seriesItems(page, id).evaluateAll((els) => els.map((el) => el.getAttribute('data-series') ?? ''))
      const other = keys.find((key) => key !== 'food')!
      expect(other, `${id} has a second key`).toBeDefined()
      const expectCounts = async (food: number) => {
        for (const key of runKeysOf('food')) await expect(drawn(page, id, key), `${id} ${key}`).toHaveCount(food)
        for (const key of runKeysOf(other)) await expect(drawn(page, id, key), `${id} ${key}`).toHaveCount(1)
      }
      await expectCounts(1)
      const item = page.getByTestId(id).locator('[data-testid="chart-series-legend-item"][data-series="food"]')
      await item.click()
      await expect(item).toHaveAttribute('aria-pressed', 'false')
      await expectCounts(0)
      await item.click()
      await expect(item).toHaveAttribute('aria-pressed', 'true')
      await expectCounts(1)
    }
  })

  for (const [position, style] of [[2, 'dashed'], [3, 'dotted']] as const) {
    test(`a key only member ${position} has gets one series item with a ${style} swatch in the line's colour, and clicking it removes that line`, async ({ page }) => {
      await openBuildSetLink(page, laterOnly[position].setId)
      const keys = await seriesItems(page, UNITS).evaluateAll((els) => els.map((el) => el.getAttribute('data-series') ?? ''))
      const present = await page.getByTestId(UNITS).locator('path[data-series]').evaluateAll((els) => els.map((el) => el.getAttribute('data-series') ?? ''))
      const otherPosition = 5 - position
      const owned = keys.filter((key) => present.includes(`m${position}:${key}`) && !present.includes(key) && !present.includes(`m${otherPosition}:${key}`))
      expect(owned.length, `a key only member ${position} has`).toBeGreaterThan(0)
      const [key] = owned
      const item = page.getByTestId(UNITS).locator(`[data-testid="chart-series-legend-item"][data-series="${key}"]`)
      await expect(item).toHaveCount(1)
      const swatch = item.getByTestId('chart-series-legend-swatch')
      await expect(swatch).toHaveCSS('border-top-style', style)
      const stroke = (await drawn(page, UNITS, `m${position}:${key}`).getAttribute('stroke'))!
      await expect(swatch).toHaveCSS('border-top-color', hexToRgb(stroke))

      await item.click()
      await expect(drawn(page, UNITS, `m${position}:${key}`)).toHaveCount(0)
      await expect(item).toHaveAttribute('aria-pressed', 'false')
    })
  }

  test('the run legend follows the series legend with an item per member carrying its position, line style and a swatch in that dash', async ({ page }) => {
    await openBuildSetLink(page, styled.setId)
    for (const id of CHART_IDS) {
      const legend = page.getByTestId(id).getByTestId('chart-run-legend')
      await expect(legend).toHaveCount(1)
      const read = await page.getByTestId(id).evaluate((el) => {
        const series = el.querySelector('[data-testid="chart-series-legend"]')!
        const run = el.querySelector('[data-testid="chart-run-legend"]')!
        return {
          follows: (series.compareDocumentPosition(run) & Node.DOCUMENT_POSITION_FOLLOWING) !== 0,
          items: [...run.querySelectorAll('[data-testid="chart-run-legend-item"]')].map((item) => ({
            text: item.textContent,
            run: item.getAttribute('data-run'),
            style: item.getAttribute('data-line-style'),
            swatch: getComputedStyle(item.firstElementChild!).borderTopStyle,
          })),
        }
      })
      expect(read.follows, `${id} run legend follows the series legend`).toBe(true)
      expect(read.items, id).toEqual([
        { text: '1. Lines first', run: '1', style: 'solid', swatch: 'solid' },
        { text: '2. Lines second', run: '2', style: 'dashed', swatch: 'dashed' },
        { text: '3. Lines third', run: '3', style: 'dotted', swatch: 'dotted' },
      ])
    }
  })

  test('a two-member set gives two run legend items and a one-member set none, in every chart', async ({ page }) => {
    await openBuildSetLink(page, twoMembers.setId)
    for (const id of CHART_IDS) await expect(page.getByTestId(id).getByTestId('chart-run-legend-item'), id).toHaveCount(2)
    await openBuildSetLink(page, oneMember.setId)
    for (const id of CHART_IDS) {
      await expect(page.getByTestId(id).getByTestId('chart-series-legend'), `${id} is drawn`).toHaveCount(1)
      await expect(page.getByTestId(id).getByTestId('chart-run-legend'), id).toHaveCount(0)
    }
  })

  test('a collapsed chart shows no run legend and gets it back on expand', async ({ page }) => {
    await openBuildSetLink(page, styled.setId)
    await expect(page.getByTestId('chart-run-legend')).toHaveCount(CHART_IDS.length)
    await collapse(page, UNITS).click()
    await expect(page.getByTestId(UNITS).getByTestId('chart-body')).toBeHidden()
    await expect(page.getByTestId(UNITS).getByTestId('chart-run-legend')).toHaveCount(0)
    await collapse(page, UNITS).click()
    await expect(page.getByTestId(UNITS).getByTestId('chart-run-legend')).toHaveCount(1)
  })

  test('the tooltip of each resource chart lists a food entry per member by its line name and no bare food entry', async ({ page }) => {
    await openBuildSetLink(page, styled.setId)
    for (const id of RESOURCE_CHARTS) {
      const names = await hoveredNames(page, id)
      expect(names.filter((name) => name.startsWith('Food')), id).toEqual(MEMBER_NAMES.map((name, i) => `Food (${i + 1}. ${name})`))
    }
  })

  test('the tooltip of a one-member set lists the bare food entry', async ({ page }) => {
    await openBuildSetLink(page, oneMember.setId)
    for (const id of RESOURCE_CHARTS) {
      const names = await hoveredNames(page, id)
      expect(names.filter((name) => name.startsWith('Food')), id).toEqual(['Food'])
    }
  })
})

const expectDifferentDurations = () => expect(new Set(MEMBER_SECONDS).size, 'the members run for different durations').toBe(MEMBER_SECONDS.length)

test.describe('the union x axis and the axis labels of a set', () => {
  test('with members of different durations the axis reaches the longest member and a shorter member line ends before it', async ({ page }) => {
    expectDifferentDurations()
    expect(MEMBER_SECONDS.indexOf(Math.max(...MEMBER_SECONDS)), 'the longest member is not the active one').toBeGreaterThan(0)
    await openBuildSetLink(page, styled.setId)
    const chart = page.getByTestId(RESOURCE_CHARTS[0])
    await expect(chart.locator('.recharts-cartesian-axis-tick-value', { hasText: /^20:00$/ })).toHaveCount(1)
    await expect
      .poll(async () => {
        const found = await readLayout(chart, { first: 'path[data-series="food"]', second: 'path[data-series="m2:food"]', third: 'path[data-series="m3:food"]' })
        if (found.first.length !== 1 || found.second.length !== 1 || found.third.length !== 1) return false
        return found.first[0].width < found.third[0].width && found.third[0].width < found.second[0].width
      })
      .toBe(true)
  })

  test('at 1280 px wide with three members of different durations, each chart has one axis label and it overlaps no number tick label', async ({ page }) => {
    expectDifferentDurations()
    await page.setViewportSize({ width: 1280, height: 900 })
    await openBuildSetLink(page, styled.setId)
    expect(await page.evaluate(() => innerWidth), 'the page is 1280 px wide').toBe(1280)
    await expect(drawn(page, RESOURCE_CHARTS[2], 'm3:food')).toHaveCount(1)
    for (const id of CHART_IDS) {
      await expect(async () => {
        const { labels, ticks } = await readLayout(page.getByTestId(id), { labels: '.recharts-label', ticks: '.recharts-cartesian-axis-tick-value' })
        expect(labels, `${id} axis labels`).toHaveLength(1)
        const [label] = labels
        const numberTicks = ticks.filter((tick) => /^\d+$/.test(tick.text))
        expect(numberTicks.length, `${id} number ticks`).toBeGreaterThan(1)
        for (const box of numberTicks) {
          const disjoint = label.x + label.width <= box.x || box.x + box.width <= label.x || label.y + label.height <= box.y || box.y + box.height <= label.y
          expect(disjoint, `${id} label overlaps tick "${box.text}"`).toBe(true)
        }
      }).toPass()
    }
  })
})
