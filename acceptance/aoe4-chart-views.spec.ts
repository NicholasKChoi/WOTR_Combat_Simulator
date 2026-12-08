import { test, expect, type APIRequestContext, type Locator, type Page } from '@playwright/test'
import type { SimulationResult } from '../lib/aoe4-build-order/model'
import { formatMinSec } from '../lib/aoe4-build-order/format-time'
import { CHART_IDS, MIN_SUPPORTED_VIEWPORT, WARM_UP_TIMEOUT_MS, WIDE_VIEWPORT, acceptBeforeUnload, buildOrderFrom, createSetFixture, lineEndYs, openBuildSetLink, openPage, plotPoint, readLayout, simulateOk, uniqueClient, waitForRun, type SetFixture } from './helpers'

const RATES = 'chart-gather-rates'
const UNITS = 'chart-units-produced'
const HOVER_FRACTION = 0.15
// The tooltip rounds to one decimal.
const TOLERANCE = 0.05
const PLAIN_PASTE = 'start 4 sheep 2 wood -> sheep'
const SHEEP_ONLY_PASTE = 'start 6 sheep -> sheep'
const BARRACKS_PASTE = ['start 6 sheep -> sheep', '@1:00 build barracks with 1 from sheep'].join('\n')
const THREE_BUILDINGS_PASTE = ['start 6 sheep -> sheep', 'move 4 sheep to wood', '@2:00 build dock with 1 from sheep', '@2:00 build barracks with 1 from sheep'].join('\n')
const DEFAULT_Y_LABELS: Record<string, string> = {
  [UNITS]: 'Count',
  [RATES]: 'Per minute',
  'chart-gathered-resources': 'Resources',
  'chart-floating-resources': 'Resources',
  'chart-population': 'Population',
}

async function runOk(page: Page, text: string): Promise<SimulationResult> {
  const response = await waitForRun(page, () => page.getByTestId('build-order-text').fill(text))
  expect(response.status()).toBe(200)
  return (await response.json()) as SimulationResult
}

const chart = (page: Page, id: string) => page.getByTestId(id)
const yLabel = (page: Page, id: string) => chart(page, id).locator('text.recharts-label[transform^="rotate(-90"]')
const option = (page: Page, id: string, view: string) => chart(page, id).locator(`[data-testid="chart-view-option"][data-view="${view}"]`)
const legendNames = (page: Page, id: string) => chart(page, id).getByTestId('chart-series-legend-item').allTextContents()
const line = (page: Page, id: string, key: string) => chart(page, id).locator(`path[data-series="${key}"]`)

async function expectPressed(page: Page, id: string, view: string, other: string) {
  await expect(option(page, id, view)).toHaveAttribute('aria-pressed', 'true')
  await expect(option(page, id, other)).toHaveAttribute('aria-pressed', 'false')
}

async function expectOtherLabelsUnchanged(page: Page, changed: string) {
  for (const id of CHART_IDS.filter((c) => c !== changed)) await expect(yLabel(page, id)).toHaveText(DEFAULT_Y_LABELS[id])
}

async function hoverPlot(page: Page, id = RATES) {
  const point = await plotPoint(page, id, HOVER_FRACTION)
  await page.mouse.move(point.x - 3, point.y)
  await page.mouse.move(point.x, point.y)
}

interface Reading {
  label: string
  values: Record<string, number>
}

async function readTooltip(page: Page, id = RATES): Promise<Reading> {
  const tooltip = chart(page, id).locator('.recharts-tooltip-wrapper')
  await expect(tooltip).toBeVisible()
  return await tooltip.evaluate((el) => {
    const values: Record<string, number> = {}
    el.querySelectorAll('.recharts-tooltip-item').forEach((item) => {
      const name = item.querySelector('.recharts-tooltip-item-name')?.textContent ?? ''
      values[name] = Number(item.querySelector('.recharts-tooltip-item-value')?.textContent)
    })
    return { label: el.querySelector('.recharts-tooltip-label')?.textContent ?? '', values }
  })
}

// Hovers the same point and returns the readings once they are stable and include `name`.
async function hoverRead(page: Page, name: string): Promise<Reading> {
  let reading: Reading | undefined
  await expect(async () => {
    await hoverPlot(page)
    reading = await readTooltip(page)
    expect(Number.isFinite(reading.values[name])).toBe(true)
  }).toPass()
  return reading!
}

const samplesAt = (result: SimulationResult, label: string) => result.times.flatMap((t, i) => (formatMinSec(t) === label ? [i] : []))

function expectOneOf(value: number, expected: number[]) {
  expect(expected.some((e) => Math.abs(e - value) <= TOLERANCE)).toBe(true)
}

const foodPathData = async (page: Page) => (await readLayout(chart(page, RATES), { food: 'path[data-series="food"]' })).food[0]?.d

// Each prefix names one run's lines: '' the bare line, 'm2:' and 'm3:' the later members'.
async function expectWoodHiddenAcrossViews(page: Page, woodItem: Locator, prefixes: string[]) {
  for (const view of ['rate', 'villagers', 'rate']) {
    await option(page, RATES, view).click()
    await expectPressed(page, RATES, view, view === 'rate' ? 'villagers' : 'rate')
    await expect(woodItem).toHaveAttribute('aria-pressed', 'false')
    for (const prefix of prefixes) {
      await expect(line(page, RATES, `${prefix}wood`)).toHaveCount(0)
      await expect(line(page, RATES, `${prefix}food`)).toHaveCount(1)
    }
  }
}

test.describe('AoE4 chart view toggles', () => {
  test('Gather rates starts as Rate; Villagers shows the gatherers at the hovered sample and Rate restores the rates', async ({ page }) => {
    await openPage(page)
    const result = await runOk(page, PLAIN_PASTE)

    await expectPressed(page, RATES, 'rate', 'villagers')
    await expect(yLabel(page, RATES)).toHaveText('Per minute')
    const rate = await hoverRead(page, 'Food')
    const idx = samplesAt(result, rate.label)
    expect(idx.length).toBeGreaterThan(0)
    expectOneOf(rate.values.Food, idx.map((i) => result.gatherRates.food[i]))
    for (const i of idx) expect(Math.abs(result.gatherers.food[i] - result.gatherRates.food[i])).toBeGreaterThan(TOLERANCE)

    await option(page, RATES, 'villagers').click()
    await expectPressed(page, RATES, 'villagers', 'rate')
    await expect(yLabel(page, RATES)).toHaveText('Villagers')
    await expectOtherLabelsUnchanged(page, RATES)
    await expect(async () => {
      const villagers = await hoverRead(page, 'Food')
      expect(villagers.label).toBe(rate.label)
      expectOneOf(villagers.values.Food, idx.map((i) => result.gatherers.food[i]))
    }).toPass()

    await option(page, RATES, 'villagers').click()
    await expectPressed(page, RATES, 'villagers', 'rate')
    await expect(yLabel(page, RATES)).toHaveText('Villagers')

    await option(page, RATES, 'rate').click()
    await expectPressed(page, RATES, 'rate', 'villagers')
    await expect(yLabel(page, RATES)).toHaveText('Per minute')
    await expect(async () => {
      const again = await hoverRead(page, 'Food')
      expect(again.label).toBe(rate.label)
      expectOneOf(again.values.Food, idx.map((i) => result.gatherRates.food[i]))
    }).toPass()
  })

  test('Units produced starts as Units; Buildings shows the production buildings and Units restores the original', async ({ page }) => {
    await openPage(page)
    const result = await runOk(page, BARRACKS_PASTE)
    expect(result.productionBuildings.length).toBeGreaterThan(0)
    const buildingNames = result.productionBuildings.map((b) => b.name)

    await expectPressed(page, UNITS, 'units', 'buildings')
    await expect(yLabel(page, UNITS)).toHaveText('Count')
    const unitNames = await legendNames(page, UNITS)
    expect(unitNames).not.toEqual(buildingNames)

    await option(page, UNITS, 'buildings').click()
    await expectPressed(page, UNITS, 'buildings', 'units')
    await expect(yLabel(page, UNITS)).toHaveText('Buildings')
    await expectOtherLabelsUnchanged(page, UNITS)
    expect(await legendNames(page, UNITS)).toEqual(buildingNames)
    await expect(chart(page, UNITS).locator('path[data-series]')).toHaveCount(buildingNames.length)

    await option(page, UNITS, 'units').click()
    await expectPressed(page, UNITS, 'units', 'buildings')
    await expect(yLabel(page, UNITS)).toHaveText('Count')
    expect(await legendNames(page, UNITS)).toEqual(unitNames)
  })

  test('Buildings draws whole-number y ticks from 0 up to the highest count and its tooltip shows whole-number counts', async ({ page }) => {
    await openPage(page)
    const result = await runOk(page, BARRACKS_PASTE)
    expect(Math.max(...result.productionBuildings.flatMap((b) => b.counts))).toBe(1)
    await option(page, UNITS, 'buildings').click()
    await expect(yLabel(page, UNITS)).toHaveText('Buildings')

    const ticks = chart(page, UNITS).locator('.recharts-cartesian-axis-tick-value[text-anchor="end"]')
    await expect(ticks.first()).toBeVisible()
    const tickValues = (await ticks.allTextContents()).map(Number)
    for (const value of tickValues) {
      expect(Number.isInteger(value)).toBe(true)
      expect(value).toBeGreaterThanOrEqual(0)
    }
    expect(Math.max(...tickValues)).toBe(2)

    await expect(async () => {
      await hoverPlot(page, UNITS)
      const values = Object.values((await readTooltip(page, UNITS)).values)
      expect(values.length).toBeGreaterThan(0)
      for (const value of values) expect(Number.isInteger(value)).toBe(true)
    }).toPass()
  })

  test('Buildings draws two buildings with equal counts as separate lines', async ({ page }) => {
    await openPage(page)
    const result = await runOk(page, BARRACKS_PASTE)
    const lastCount = (key: string) => result.productionBuildings.find((b) => b.baseId === key)?.counts.at(-1)
    expect(lastCount('capital-town-center')).toBe(1)
    expect(lastCount('barracks')).toBe(1)
    await option(page, UNITS, 'buildings').click()
    await expect(line(page, UNITS, 'capital-town-center')).toHaveCount(1)
    await expect(line(page, UNITS, 'barracks')).toHaveCount(1)

    const [townCenterEnd, barracksEnd] = await lineEndYs(page, UNITS, ['capital-town-center', 'barracks'])
    expect(Number.isFinite(townCenterEnd)).toBe(true)
    expect(Number.isFinite(barracksEnd)).toBe(true)
    expect(townCenterEnd).not.toBe(barracksEnd)
  })

  test('hiding a Buildings line in the legend widens the gap between the remaining lines', async ({ page }) => {
    await openPage(page)
    const result = await runOk(page, THREE_BUILDINGS_PASTE)
    const [first, second, last] = result.productionBuildings.map((b) => b.baseId)
    expect(result.productionBuildings).toHaveLength(3)
    expect(result.productionBuildings.every((b) => b.counts.at(-1) === 1)).toBe(true)
    await option(page, UNITS, 'buildings').click()

    const gap = async () => {
      const [firstEnd, secondEnd] = await lineEndYs(page, UNITS, [first, second])
      return Math.abs(firstEnd - secondEnd)
    }
    const before = await gap()
    expect(before).toBeGreaterThan(0)

    await chart(page, UNITS).locator(`[data-testid="chart-series-legend-item"][data-series="${last}"]`).click()
    await expect(line(page, UNITS, last)).toHaveCount(0)
    await expect.poll(gap).toBeGreaterThan(before)
  })

  test('a toggle works while its chart is collapsed and the new view is shown on expand', async ({ page }) => {
    await openPage(page)
    const body = chart(page, RATES).getByTestId('chart-body')
    await chart(page, RATES).getByTestId('chart-collapse').click()
    await expect(body).toBeHidden()
    await expect(option(page, RATES, 'villagers')).toBeVisible()

    await option(page, RATES, 'villagers').click()
    await expectPressed(page, RATES, 'villagers', 'rate')
    await expect(body).toBeHidden()

    await chart(page, RATES).getByTestId('chart-collapse').click()
    await expect(body).toBeVisible()
    await expect(yLabel(page, RATES)).toHaveText('Villagers')
  })

  test('a reload resets both charts to Rate and Units', async ({ page }) => {
    await openPage(page)
    await option(page, RATES, 'villagers').click()
    await option(page, UNITS, 'buildings').click()
    await expectPressed(page, RATES, 'villagers', 'rate')
    await expectPressed(page, UNITS, 'buildings', 'units')

    acceptBeforeUnload(page)
    await openPage(page)
    await expectPressed(page, RATES, 'rate', 'villagers')
    await expectPressed(page, UNITS, 'units', 'buildings')
    await expect(yLabel(page, RATES)).toHaveText('Per minute')
    await expect(yLabel(page, UNITS)).toHaveText('Count')
  })

  test('Enter and Space on a focused option select it', async ({ page }) => {
    await openPage(page)
    await option(page, RATES, 'villagers').focus()
    await page.keyboard.press('Enter')
    await expectPressed(page, RATES, 'villagers', 'rate')
    await option(page, RATES, 'rate').focus()
    await page.keyboard.press('Space')
    await expectPressed(page, RATES, 'rate', 'villagers')
  })

  test('a hidden series stays hidden across the Rate and Villagers switch', async ({ page }) => {
    await openPage(page)
    await runOk(page, PLAIN_PASTE)
    await expect(line(page, RATES, 'food')).toHaveCount(1)
    const ratePath = await foodPathData(page)

    await option(page, RATES, 'villagers').click()
    await expect(yLabel(page, RATES)).toHaveText('Villagers')
    await expect(line(page, RATES, 'food')).toHaveCount(1)
    expect(await foodPathData(page)).not.toEqual(ratePath)

    const woodItem = chart(page, RATES).locator('[data-testid="chart-series-legend-item"][data-series="wood"]')
    await woodItem.click()
    await expect(woodItem).toHaveAttribute('aria-pressed', 'false')
    await expectWoodHiddenAcrossViews(page, woodItem, [''])
  })

  for (const viewport of [MIN_SUPPORTED_VIEWPORT, WIDE_VIEWPORT]) {
    test(`no two axis tick labels overlap, none is clipped, and the page does not scroll sideways at ${viewport.width} px wide`, async ({ page }) => {
      await page.setViewportSize(viewport)
      await openPage(page)
      await runOk(page, BARRACKS_PASTE)
      await option(page, UNITS, 'buildings').click()
      await expectPressed(page, UNITS, 'buildings', 'units')

      for (const id of CHART_IDS) {
        await expect(chart(page, id).locator('.recharts-cartesian-axis-tick-value', { hasText: /^0:00$/ }).first()).toBeVisible()
        const read = await chart(page, id).evaluate((el) => {
          const bounds = el.querySelector('svg')!.getBoundingClientRect()
          const ticks = [...el.querySelectorAll('.recharts-cartesian-axis-tick-value')].map((t) => {
            const r = t.getBoundingClientRect()
            return { text: t.textContent ?? '', left: r.left, right: r.right, top: r.top, bottom: r.bottom }
          })
          return { bounds: { left: bounds.left, right: bounds.right, top: bounds.top, bottom: bounds.bottom }, ticks, scrollWidth: document.documentElement.scrollWidth, clientWidth: document.documentElement.clientWidth }
        })
        expect(read.ticks.length).toBeGreaterThan(2)
        expect(read.ticks.some((t) => t.text === '0:00')).toBe(true)
        read.ticks.forEach((a, i) => {
          expect(a.left, `${id} "${a.text}" clipped`).toBeGreaterThanOrEqual(read.bounds.left)
          expect(a.right, `${id} "${a.text}" clipped`).toBeLessThanOrEqual(read.bounds.right)
          expect(a.bottom, `${id} "${a.text}" clipped`).toBeLessThanOrEqual(read.bounds.bottom)
          for (const b of read.ticks.slice(i + 1)) {
            const disjoint = a.right <= b.left || b.right <= a.left || a.bottom <= b.top || b.bottom <= a.top
            expect(disjoint, `${id} "${a.text}" overlaps "${b.text}"`).toBe(true)
          }
        })
        expect(read.scrollWidth).toBeLessThanOrEqual(read.clientWidth)
      }
    })
  }
})

const LATER_BARRACKS_PASTE = ['start 6 sheep -> sheep', '@1:10 build barracks with 1 from sheep'].join('\n')
const THIRD_PASTE = 'start 2 sheep 4 wood -> sheep'
const MEMBER_SECONDS = 300
const memberOf = (name: string, text: string) => ({ durationSeconds: MEMBER_SECONDS, buildOrder: { ...buildOrderFrom(text), name } })
const runOf = (request: APIRequestContext, text: string) => simulateOk<SimulationResult>(request, buildOrderFrom(text), MEMBER_SECONDS, WARM_UP_TIMEOUT_MS)
const buildingIds = (result: SimulationResult) => result.productionBuildings.map((b) => b.baseId)
const lastCount = (result: SimulationResult, id: string) => result.productionBuildings.find((b) => b.baseId === id)?.counts.at(-1)
const RATE_FOODS = { first: 'path[data-series="food"]', second: 'path[data-series="m2:food"]', third: 'path[data-series="m3:food"]' }

// Resolves with the three food paths of Gather rates once two reads in a row agree.
async function settledFoodPaths(page: Page): Promise<(string | null)[]> {
  let previous = ''
  await expect
    .poll(async () => {
      const { first, second, third } = await readLayout(chart(page, RATES), RATE_FOODS)
      const current = JSON.stringify([first[0]?.d, second[0]?.d, third[0]?.d])
      const same = current === previous
      previous = current
      return same
    })
    .toBe(true)
  return JSON.parse(previous)
}

test.describe('AoE4 chart views for a set', () => {
  let sharedBarracks: SetFixture
  let laterBarracks: SetFixture
  let gatherers: SetFixture

  test.beforeAll(async ({ request }) => {
    const first = await runOf(request, BARRACKS_PASTE)
    const second = await runOf(request, LATER_BARRACKS_PASTE)
    const plain = await runOf(request, SHEEP_ONLY_PASTE)
    const thirdRun = await runOf(request, THIRD_PASTE)
    const firstRun = await runOf(request, PLAIN_PASTE)
    for (const run of [first, second]) expect(lastCount(run, 'barracks')).toBe(1)
    expect(buildingIds(plain), 'the sheep-only run builds no barracks').not.toContain('barracks')
    const foods = [firstRun, plain, thirdRun].map((run) => run.gatherers.food.join())
    expect(new Set(foods).size, 'the three members gather food with different villager counts').toBe(3)

    const client = uniqueClient('aoe4-chart-views-set')
    sharedBarracks = await createSetFixture(request, [memberOf('Barracks early', BARRACKS_PASTE), memberOf('Barracks late', LATER_BARRACKS_PASTE)], client)
    laterBarracks = await createSetFixture(request, [memberOf('No barracks', SHEEP_ONLY_PASTE), memberOf('Has barracks', BARRACKS_PASTE)], client)
    gatherers = await createSetFixture(request, [memberOf('Gather first', PLAIN_PASTE), memberOf('Gather second', SHEEP_ONLY_PASTE), memberOf('Gather third', THIRD_PASTE)], client)
  })

  test('Buildings ends a later member line at the height of the bare line for a shared building, and distinct buildings stay at distinct heights', async ({ page }) => {
    await openBuildSetLink(page, sharedBarracks.setId)
    await option(page, UNITS, 'buildings').click()
    for (const key of ['barracks', 'm2:barracks', 'capital-town-center', 'm2:capital-town-center']) await expect(line(page, UNITS, key)).toHaveCount(1)
    await expect(async () => {
      const [barracks, laterBarracksEnd, townCenter, laterTownCenter] = await lineEndYs(page, UNITS, ['barracks', 'm2:barracks', 'capital-town-center', 'm2:capital-town-center'])
      expect(laterBarracksEnd).toBe(barracks)
      expect(laterTownCenter).toBe(townCenter)
      expect(barracks).not.toBe(townCenter)
    }).toPass()
  })

  test('Buildings draws only the later member line for a building only that member has and one line per member for a shared building', async ({ page }) => {
    await openBuildSetLink(page, laterBarracks.setId)
    await option(page, UNITS, 'buildings').click()
    await expect(yLabel(page, UNITS)).toHaveText('Buildings')
    await expect(line(page, UNITS, 'm2:barracks')).toHaveCount(1)
    await expect(line(page, UNITS, 'barracks')).toHaveCount(0)
    await expect(line(page, UNITS, 'capital-town-center')).toHaveCount(1)
    await expect(line(page, UNITS, 'm2:capital-town-center')).toHaveCount(1)
  })

  test('Villagers draws each member line from that member gatherers and a hidden series stays hidden in every member line across the switch', async ({ page }) => {
    await openBuildSetLink(page, gatherers.setId)
    const ratePaths = await settledFoodPaths(page)
    expect(new Set(ratePaths).size, 'the three Rate paths differ').toBe(3)
    for (const key of ['wood', 'm2:wood', 'm3:wood']) await expect(line(page, RATES, key)).toHaveCount(1)

    await option(page, RATES, 'villagers').click()
    await expect(yLabel(page, RATES)).toHaveText('Villagers')
    await expect
      .poll(async () => {
        const paths = await settledFoodPaths(page)
        return paths.every((d, i) => d !== null && d !== ratePaths[i]) && new Set(paths).size === 3
      })
      .toBe(true)

    const woodItem = chart(page, RATES).locator('[data-testid="chart-series-legend-item"][data-series="wood"]')
    await woodItem.click()
    await expect(woodItem).toHaveAttribute('aria-pressed', 'false')
    await expectWoodHiddenAcrossViews(page, woodItem, ['', 'm2:', 'm3:'])
  })
})
