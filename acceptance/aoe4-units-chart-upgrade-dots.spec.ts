import { test, expect, type APIRequestContext, type Locator, type Page } from '@playwright/test'
import type { ChartMarker, SimulationResult } from '../lib/aoe4-build-order/model'
import { formatMinSec } from '../lib/aoe4-build-order/format-time'
import { markerLabel } from '../components/apps/aoe4-build-order/chart-markers'
import { runKey } from '../components/apps/aoe4-build-order/chart-rows'
import { upgradeTierName } from '../components/apps/aoe4-build-order/result-series'
import { listBuilds } from '../lib/aoe4-build-order/builds'
import { formatBuildOrderText } from '../lib/aoe4-build-order/parse-text'
import {
  CHART_IDS,
  WARM_UP_TIMEOUT_MS,
  WIDE_VIEWPORT,
  buildOrderFrom,
  createSetFixture,
  openBuildSetLink,
  openPage,
  plotPoint,
  simulateOk,
  uniqueClient,
  waitForRun,
} from './helpers'

const BUILD_LABEL = "ENG Knight/Longbow (King's Palace)"
const PREFIXED_BUILD_LABEL = 'ENG Spear/Longbow into MAA/Crossbow'
const UNITS = 'chart-units-produced'
const LINE = 'longbowman'
const DOT = '[data-testid="chart-upgrade-dot"]'
const TIER = '[data-testid="chart-upgrade-tier"]'
const RING = '[data-testid="chart-run-upgrade-dot"]'
const RING_TIER = '[data-testid="chart-run-upgrade-tier"]'
const ANY_DOT = `${DOT}, ${RING}`
const ANY_TIER = `${TIER}, ${RING_TIER}`
const BOX_TOLERANCE_PX = 0.5
// Closer to the plot's right edge than the "Veteran" text is wide, so the text cannot sit to the dot's right.
const NEAR_RIGHT_EDGE_PX = 40
// The Spear/Longbow build researches no man-at-arms upgrade; these two land two tiers on the Man-at-arms line (the elite upgrades need Imperial, which no run here reaches).
const MAA_LINE = 'man-at-arms'
const MAA_ANCHOR = 'research steeled-arrow'
const MAA_TIER_STEPS = 'research early-men-at-arms\nresearch men-at-arms'
// The Knight/Longbow build runs 1200 s with its only longbowman upgrade near 838 s.
const FULL_DURATION = 1200
const NEAR_FULL_DURATION = 1190
const ON_LINE_PX = 1.5
const WHITE = 'rgb(255, 255, 255)'
// Six extra longbowmen queued before this research push its upgrade to ~904 s, between two samples where the line rises by one.
const RISING_ANCHOR = 'research iron-undermesh'
const RISING_EXTRA = 'produce longbowman from archery-range\n'.repeat(6).trimEnd()

test.describe.configure({ timeout: 90_000 })
test.use({ viewport: WIDE_VIEWPORT })

const chart = (page: Page, id = UNITS) => page.getByTestId(id)
const legendItem = (page: Page, key: string) => chart(page).locator(`[data-testid="chart-series-legend-item"][data-series="${key}"]`)
const markerItem = (page: Page, kind: string) => page.locator(`[data-testid="chart-marker-legend-item"][data-kind="${kind}"]`)
const lineOf = (page: Page, key: string) => chart(page).locator(`path[data-series="${key}"]`)
const dotsOf = (page: Page, selector: string) => chart(page).locator(selector)
const yLabel = (page: Page) => chart(page).locator('text.recharts-label[transform^="rotate(-90"]')
const viewOption = (page: Page, view: string) => chart(page).locator(`[data-testid="chart-view-option"][data-view="${view}"]`)

const upgradesOf = (result: SimulationResult): ChartMarker[] => result.markers.filter((m) => m.unit === LINE)
const dotMarkers = (result: SimulationResult): ChartMarker[] => {
  const lines = new Set(result.unitsProduced.map((u) => u.baseId))
  return result.markers.filter((m) => m.unit !== undefined && lines.has(m.unit))
}

async function load(page: Page): Promise<SimulationResult> {
  await openPage(page)
  const response = await waitForRun(page, () => page.getByTestId('build-order-select').selectOption({ label: BUILD_LABEL }))
  expect(response.status()).toBe(200)
  const result = (await response.json()) as SimulationResult
  expect(result.durationSeconds).toBe(FULL_DURATION)
  expect(result.unitsProduced.filter((u) => u.baseId === LINE).length, 'longbowman is produced in two or more tiers').toBeGreaterThanOrEqual(2)
  expect(upgradesOf(result).length, 'the build has a longbowman upgrade marker').toBeGreaterThanOrEqual(1)
  return result
}

async function rerun(page: Page, durationSeconds: number): Promise<SimulationResult> {
  const response = await waitForRun(page, () => page.getByTestId('duration-seconds').fill(String(durationSeconds)))
  expect(response.status()).toBe(200)
  const result = (await response.json()) as SimulationResult
  expect(result.durationSeconds).toBe(durationSeconds)
  return result
}

interface DotReading {
  at: string | null
  label: string | null
  title: string | null
  fill: string
  stroke: string
  dash: string
  r: number
  cx: number
  cy: number
  distance: number
  lineStroke: string
  lineDash: string
  order: number
  kind: string | null
  run: string | null
  series: string | null
}

// Every dot matching `dotSelector` is read with the path of its own series in one evaluate: the dot's centre and the
// path are compared in the same user-space units, so a redraw between reads cannot split them. `order` is the dot's
// place among every filled dot and ring in the document.
function readDots(root: Locator, dotSelector: string): Promise<DotReading[]> {
  return root.evaluate(
    (el, found) => {
      const distanceTo = (line: Element | null, px: number, py: number) => {
        const runs: [number, number][][] = []
        for (const [, command, x, y] of (line?.getAttribute('d') ?? '').matchAll(/([ML])\s*(-?[\d.e+-]+)[ ,](-?[\d.e+-]+)/g)) {
          if (command === 'M') runs.push([])
          runs.at(-1)?.push([Number(x), Number(y)])
        }
        let best = Infinity
        for (const run of runs) {
          for (let i = 0; i < run.length; i++) {
            const [ax, ay] = run[i]
            const [bx, by] = run[i + 1] ?? run[i]
            const length = (bx - ax) ** 2 + (by - ay) ** 2
            const t = length === 0 ? 0 : Math.max(0, Math.min(1, ((px - ax) * (bx - ax) + (py - ay) * (by - ay)) / length))
            best = Math.min(best, Math.hypot(px - (ax + t * (bx - ax)), py - (ay + t * (by - ay))))
          }
        }
        return best
      }
      const all = [...el.querySelectorAll('[data-testid="chart-upgrade-dot"], [data-testid="chart-run-upgrade-dot"]')]
      return [...el.querySelectorAll(found.dotSelector)].map((dot) => {
        const series = dot.getAttribute('data-series')
        const line = el.querySelector(`path[data-series="${series}"]`)
        const style = getComputedStyle(dot)
        const cx = Number(dot.getAttribute('cx'))
        const cy = Number(dot.getAttribute('cy'))
        return {
          at: dot.getAttribute('data-at'),
          label: dot.getAttribute('data-label'),
          title: dot.parentElement?.querySelector(':scope > title')?.textContent ?? null,
          fill: style.fill,
          stroke: style.stroke,
          dash: style.strokeDasharray,
          r: Number(dot.getAttribute('r')),
          cx,
          cy,
          distance: distanceTo(line, cx, cy),
          lineStroke: line ? getComputedStyle(line).stroke : '',
          lineDash: line ? getComputedStyle(line).strokeDasharray : '',
          order: all.indexOf(dot),
          kind: dot.getAttribute('data-testid'),
          run: dot.getAttribute('data-run'),
          series,
        }
      })
    },
    { dotSelector },
  )
}

async function expectOnLine(page: Page, selector: string, count: number): Promise<DotReading[]> {
  let dots: DotReading[] = []
  await expect
    .poll(async () => {
      dots = await readDots(chart(page), selector)
      return dots.length === count && dots.every((d) => d.distance <= ON_LINE_PX)
    })
    .toBe(true)
  return dots
}

async function expectNoDots(page: Page) {
  await expect(dotsOf(page, ANY_DOT)).toHaveCount(0)
}

async function expectNoDotsElsewhere(page: Page) {
  for (const id of CHART_IDS.filter((c) => c !== UNITS)) await expect(chart(page, id).locator(ANY_DOT)).toHaveCount(0)
}

async function dragZoom(page: Page, from: number, to: number) {
  const start = await plotPoint(page, UNITS, from)
  await page.mouse.move(start.x, start.y)
  await page.mouse.down()
  const end = await plotPoint(page, UNITS, to)
  await page.mouse.move(end.x, end.y, { steps: 8 })
  await page.mouse.up()
}

// The Longbowman tooltip reading when hovering `fraction` of the plot, with the sample the label names.
async function hoverLongbowman(page: Page, fraction: number): Promise<{ label: string; value: number }> {
  let reading = { label: '', value: NaN }
  await expect(async () => {
    const point = await plotPoint(page, UNITS, fraction)
    await page.mouse.move(point.x - 3, point.y)
    await page.mouse.move(point.x, point.y)
    reading = await chart(page).locator('.recharts-tooltip-wrapper').evaluate((el) => {
      const item = [...el.querySelectorAll('.recharts-tooltip-item')].find((i) => i.querySelector('.recharts-tooltip-item-name')?.textContent === 'Longbowman')
      return { label: el.querySelector('.recharts-tooltip-label')?.textContent ?? '', value: Number(item?.querySelector('.recharts-tooltip-item-value')?.textContent) }
    })
    expect(Number.isFinite(reading.value)).toBe(true)
  }).toPass()
  return reading
}

// A window early in the run excludes every upgrade and drops all dots and rings; a later window that includes them runs `restored`.
async function expectZoomDropsThenRestores(page: Page, upgrades: number[], restored: () => Promise<void>) {
  await dragZoom(page, 0.1, 0.4)
  await expect.poll(() => zoomWindow(page)).not.toBeNull()
  const early = (await zoomWindow(page))!
  for (const at of upgrades) expect(at, 'the upgrade lies after the early window').toBeGreaterThan(early.to)
  await expectNoDots(page)

  await page.getByTestId('chart-zoom-reset').click()
  await expect.poll(() => zoomWindow(page)).toBeNull()
  await dragZoom(page, 0.6, 0.8)
  await expect.poll(() => zoomWindow(page)).not.toBeNull()
  const around = (await zoomWindow(page))!
  for (const at of upgrades) {
    expect(at, 'the upgrade lies inside the later window').toBeGreaterThanOrEqual(around.from)
    expect(at).toBeLessThanOrEqual(around.to)
  }
  await restored()
}

const zoomWindow = (page: Page) =>
  chart(page).evaluate((el) => {
    const from = el.getAttribute('data-zoom-from')
    const to = el.getAttribute('data-zoom-to')
    return from === null || to === null ? null : { from: Number(from), to: Number(to) }
  })

test.describe('AoE4 Units chart unit lines and upgrade dots', () => {
  test('the Units chart draws one line per unit line, named by its line name, with the Count label', async ({ page }) => {
    const result = await load(page)
    const lines = new Map(result.unitsProduced.map((u) => [u.baseId, u.lineName]))

    await expect(lineOf(page, LINE)).toHaveCount(1)
    for (const { unitId } of result.unitsProduced.filter((u) => u.unitId !== u.baseId)) await expect(lineOf(page, unitId)).toHaveCount(0)
    await expect(chart(page).locator('path[data-series]')).toHaveCount(lines.size)
    await expect(chart(page).getByTestId('chart-series-legend-item')).toHaveText([...lines.values()])
    await expect(yLabel(page)).toHaveText('Count')
  })

  test('a unit line whose tier names carry a prefix is named by its line name in the legend', async ({ page }) => {
    await openPage(page)
    const response = await waitForRun(page, () => page.getByTestId('build-order-select').selectOption({ label: PREFIXED_BUILD_LABEL }))
    const result = (await response.json()) as SimulationResult
    expect(result.unitsProduced.some((u) => u.name !== u.lineName), 'a tier name differs from its line name').toBe(true)

    const names = new Map(result.unitsProduced.map((u) => [u.baseId, u.lineName]))
    await expect(chart(page).getByTestId('chart-series-legend-item')).toHaveText([...names.values()])
  })

  test('the Longbowman line adds the counts of its tiers at every sample', async ({ page }) => {
    const result = await load(page)
    const tiers = result.unitsProduced.filter((u) => u.baseId === LINE)
    for (const fraction of [0.5, 0.95]) {
      const { label, value } = await hoverLongbowman(page, fraction)
      const i = result.times.findIndex((t) => formatMinSec(t) === label)
      expect(i, `a sample is labelled ${label}`).toBeGreaterThanOrEqual(0)
      const counts = tiers.map((u) => u.counts[i])
      expect(counts.filter((c) => c > 0), 'one tier holds every longbowman here, so a line drawn from the other tier misses the sum').toHaveLength(1)
      expect(value).toBe(counts.reduce((a, b) => a + b, 0))
    }
  })

  test('each longbowman upgrade is a dot on the longbowman line, in the line colour with a white stroke and a time title', async ({ page }) => {
    const result = await load(page)
    const upgrades = upgradesOf(result)
    await expect(dotsOf(page, DOT)).toHaveCount(dotMarkers(result).length)

    const dots = await expectOnLine(page, `${DOT}[data-series="${LINE}"]`, upgrades.length)
    expect(dots.map((d) => Number(d.at))).toEqual(upgrades.map((m) => m.at))
    expect(dots.map((d) => d.label)).toEqual(upgrades.map((m) => m.label))
    expect(dots.map((d) => d.title)).toEqual(upgrades.map(markerLabel))
    for (const dot of dots) {
      expect(dot.fill).toBe(dot.lineStroke)
      expect(dot.stroke).toBe(WHITE)
      expect(dot.r).toBe(4)
    }
  })

  test('an upgrade between two samples where the line rises is drawn on the line', async ({ page }) => {
    const base = await load(page)
    const text = await page.getByTestId('build-order-text').inputValue()
    expect(text).toContain(RISING_ANCHOR)
    const response = await waitForRun(page, () => page.getByTestId('build-order-text').fill(text.replace(RISING_ANCHOR, `${RISING_ANCHOR}\n${RISING_EXTRA}`)))
    const result = (await response.json()) as SimulationResult
    const [upgrade] = upgradesOf(result)
    const after = result.times.findIndex((t) => t > upgrade.at)
    const lineAt = (i: number) => result.unitsProduced.filter((u) => u.baseId === LINE).reduce((sum, u) => sum + u.counts[i], 0)
    expect(upgradesOf(result)).toHaveLength(1)
    expect(upgrade.at, 'the upgrade moved off the template').not.toBe(upgradesOf(base)[0].at)
    expect(result.times[after - 1], 'the upgrade lies between two samples').toBeLessThan(upgrade.at)
    expect(lineAt(after) - lineAt(after - 1), 'the line rises across the upgrade').toBeGreaterThanOrEqual(1)
    await expectOnLine(page, `${DOT}[data-series="${LINE}"]`, 1)

    await rerun(page, NEAR_FULL_DURATION)
    await expectOnLine(page, `${DOT}[data-series="${LINE}"]`, 1)

    const before = await rerun(page, Math.floor(upgrade.at / 5) * 5 - 20)
    expect(upgradesOf(before)).toHaveLength(0)
    await expect(dotsOf(page, DOT)).toHaveCount(0)
  })

  test('hiding Longbowman in the series legend removes its line and dots, and showing it brings them back', async ({ page }) => {
    const result = await load(page)
    await expect(dotsOf(page, DOT)).toHaveCount(dotMarkers(result).length)

    await legendItem(page, LINE).click()
    await expect(legendItem(page, LINE)).toHaveAttribute('aria-pressed', 'false')
    await expect(lineOf(page, LINE)).toHaveCount(0)
    await expect(dotsOf(page, `${DOT}[data-series="${LINE}"]`)).toHaveCount(0)
    await expect(dotsOf(page, DOT)).toHaveCount(dotMarkers(result).length - upgradesOf(result).length)

    await legendItem(page, LINE).click()
    await expect(lineOf(page, LINE)).toHaveCount(1)
    await expect(dotsOf(page, DOT)).toHaveCount(dotMarkers(result).length)
  })

  test('hiding the unit-tier markers removes their vertical lines and leaves every dot drawn', async ({ page }) => {
    const result = await load(page)
    const tierLines = chart(page).locator('[data-testid="chart-marker"][data-kind="unit-tier"]')
    await expect(tierLines).toHaveCount(upgradesOf(result).length)

    await markerItem(page, 'unit-tier').click()
    await expect(tierLines).toHaveCount(0)
    await expect(dotsOf(page, DOT)).toHaveCount(dotMarkers(result).length)
  })

  test('the Buildings view and the other charts draw no upgrade dots, and Units brings them back', async ({ page }) => {
    const result = await load(page)
    await expect(dotsOf(page, DOT)).toHaveCount(dotMarkers(result).length)
    await expectNoDotsElsewhere(page)

    await viewOption(page, 'buildings').click()
    await expect(yLabel(page)).toHaveText('Buildings')
    await expectNoDots(page)
    await expectNoDotsElsewhere(page)

    await viewOption(page, 'units').click()
    await expect(dotsOf(page, DOT)).toHaveCount(dotMarkers(result).length)
  })

  test('a zoom window that excludes the upgrade drops its dots, and a window that includes it brings them back', async ({ page }) => {
    const full = await load(page)
    const at = upgradesOf(full).at(0)!.at

    await expectZoomDropsThenRestores(page, [at], async () => {
      await expect(dotsOf(page, `${DOT}[data-series="${LINE}"]`)).toHaveCount(upgradesOf(full).length)
    })
  })

})

interface Rect {
  left: number
  top: number
  right: number
  bottom: number
}

interface TierReading {
  testId: string | null
  series: string | null
  label: string | null
  at: string | null
  text: string
  opacity: number
  hasLabelClass: boolean
  rect: Rect
}

interface TierSnapshot {
  plot: Rect | null
  texts: TierReading[]
  dots: { series: string | null; label: string | null; at: string | null; cx: number; cy: number }[]
}

// The texts, the dots and the plot are read in one evaluate so a redraw cannot split them.
function readTiers(root: Locator, textSelector: string, dotSelector: string): Promise<TierSnapshot> {
  return root.evaluate(
    (el, found) => {
      const box = (node: Element): Rect => {
        const r = node.getBoundingClientRect()
        return { left: r.left, top: r.top, right: r.right, bottom: r.bottom }
      }
      const grid = el.querySelector('.recharts-cartesian-grid')
      return {
        plot: grid ? box(grid) : null,
        texts: [...el.querySelectorAll(found.textSelector)].map((t) => {
          const style = getComputedStyle(t)
          return {
            testId: t.getAttribute('data-testid'),
            series: t.getAttribute('data-series'),
            label: t.getAttribute('data-label'),
            at: t.getAttribute('data-at'),
            text: t.textContent ?? '',
            opacity: Number(style.opacity) * Number(style.fillOpacity),
            hasLabelClass: t.classList.contains('recharts-label'),
            rect: box(t),
          }
        }),
        dots: [...el.querySelectorAll(found.dotSelector)].map((d) => {
          const r = d.getBoundingClientRect()
          return { series: d.getAttribute('data-series'), label: d.getAttribute('data-label'), at: d.getAttribute('data-at'), cx: (r.left + r.right) / 2, cy: (r.top + r.bottom) / 2 }
        }),
      }
    },
    { textSelector, dotSelector },
  )
}

const hasArea = (r: Rect) => r.right - r.left > 0 && r.bottom - r.top > 0
const insidePlot = (r: Rect, plot: Rect) =>
  r.left >= plot.left - BOX_TOLERANCE_PX && r.right <= plot.right + BOX_TOLERANCE_PX && r.top >= plot.top - BOX_TOLERANCE_PX && r.bottom <= plot.bottom + BOX_TOLERANCE_PX
const overlap = (a: Rect, b: Rect) => Math.min(a.right, b.right) - Math.max(a.left, b.left) > 0 && Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top) > 0

const tiersOf = (page: Page, selector: string) => chart(page).locator(selector)

const baseKey = (series: string | null) => (series ?? '').replace(/^m\d:/, '')

// Each text names the tier of the dot with the same series, label and time, sits inside the plot, and does not cover its dot's centre.
function tiersMatchDots(snapshot: TierSnapshot, count: number): boolean {
  const { plot, texts, dots } = snapshot
  if (!plot || texts.length !== count || dots.length < count) return false
  return texts.every((t) => {
    const dot = dots.find((d) => d.series === t.series && d.label === t.label && d.at === t.at)
    const covers = dot !== undefined && dot.cx >= t.rect.left && dot.cx <= t.rect.right && dot.cy >= t.rect.top && dot.cy <= t.rect.bottom
    return dot !== undefined && !covers && hasArea(t.rect) && insidePlot(t.rect, plot) && !t.hasLabelClass && t.text === upgradeTierName(t.label ?? '', baseKey(t.series))
  })
}

async function expectTiers(page: Page, textSelector: string, dotSelector: string, count: number): Promise<TierSnapshot> {
  let snapshot!: TierSnapshot
  await expect
    .poll(async () => {
      snapshot = await readTiers(chart(page), textSelector, dotSelector)
      return tiersMatchDots(snapshot, count)
    })
    .toBe(true)
  return snapshot
}

async function expectNoTiers(page: Page) {
  await expect(tiersOf(page, ANY_TIER)).toHaveCount(0)
}

test.describe('AoE4 Units chart upgrade dot tier texts', () => {
  test('each current upgrade dot shows its tier name beside it, inside the plot, with the dot data attributes', async ({ page }) => {
    const result = await load(page)
    const dots = dotMarkers(result)
    const snapshot = await expectTiers(page, TIER, DOT, dots.length)
    expect(snapshot.texts.map((t) => t.opacity)).toEqual(dots.map(() => 1))
    const longbow = snapshot.texts.filter((t) => t.series === LINE)
    expect(longbow.map((t) => t.text)).toEqual(upgradesOf(result).map((m) => upgradeTierName(m.label, LINE)))
    expect(longbow.map((t) => t.text)).toContain('Veteran')
  })

  test('two tiers researched on one line show two different tier texts', async ({ page }) => {
    await openPage(page)
    await waitForRun(page, () => page.getByTestId('build-order-select').selectOption({ label: PREFIXED_BUILD_LABEL }))
    const text = await page.getByTestId('build-order-text').inputValue()
    expect(text).toContain(MAA_ANCHOR)
    const response = await waitForRun(page, () => page.getByTestId('build-order-text').fill(text.replace(MAA_ANCHOR, `${MAA_TIER_STEPS}\n${MAA_ANCHOR}`)))
    const result = (await response.json()) as SimulationResult
    const upgrades = result.markers.filter((m) => m.unit === MAA_LINE)
    expect(upgrades.map((m) => m.label)).toEqual(['early-men-at-arms', 'men-at-arms'])

    const count = dotMarkers(result).length
    const snapshot = await expectTiers(page, TIER, DOT, count)
    expect(snapshot.texts.filter((t) => t.series === MAA_LINE).map((t) => t.text)).toEqual(['Early', 'Upgrade'])
    await expect
      .poll(async () => {
        const now = await readTiers(chart(page), TIER, DOT)
        const line = now.texts.filter((t) => t.series === MAA_LINE)
        return tiersMatchDots(now, count) && line.length === 2 && !overlap(line[0].rect, line[1].rect)
      }, { message: 'the two texts do not cover each other' })
      .toBe(true)
  })

  test('hiding the line, zooming past the upgrade, and the Buildings view remove the tier texts, and showing them again brings them back', async ({ page }) => {
    const result = await load(page)
    const current = dotMarkers(result).length
    await expectTiers(page, TIER, DOT, current)
    await expectNoDotsElsewhere(page)
    for (const id of CHART_IDS.filter((c) => c !== UNITS)) await expect(chart(page, id).locator(TIER)).toHaveCount(0)

    await legendItem(page, LINE).click()
    await expect(tiersOf(page, `${TIER}[data-series="${LINE}"]`)).toHaveCount(0)
    await expect(tiersOf(page, TIER)).toHaveCount(current - upgradesOf(result).length)
    await legendItem(page, LINE).click()
    await expectTiers(page, TIER, DOT, current)

    await dragZoom(page, 0.1, 0.4)
    await expect.poll(() => zoomWindow(page)).not.toBeNull()
    await expectNoDots(page)
    await expectNoTiers(page)
    await page.getByTestId('chart-zoom-reset').click()
    await expect.poll(() => zoomWindow(page)).toBeNull()
    await expectTiers(page, TIER, DOT, current)

    await viewOption(page, 'buildings').click()
    await expect(yLabel(page)).toHaveText('Buildings')
    await expectNoTiers(page)
    await viewOption(page, 'units').click()
    await expectTiers(page, TIER, DOT, current)
  })

  test('a dot just inside the right edge of a zoom window has its tier text inside the plot', async ({ page }) => {
    const result = await load(page)
    const at = upgradesOf(result).at(0)!.at
    await dragZoom(page, 0.5, at / FULL_DURATION + 0.005)
    await expect.poll(() => zoomWindow(page)).not.toBeNull()
    const window = (await zoomWindow(page))!
    expect(at, 'the upgrade lies inside the window').toBeGreaterThanOrEqual(window.from)
    const snapshot = await expectTiers(page, TIER, DOT, dotMarkers(result).filter((m) => m.at >= window.from && m.at <= window.to).length)
    const dot = snapshot.dots.find((d) => d.series === LINE)!
    expect(snapshot.plot!.right - dot.cx, 'the dot lies near the right edge').toBeLessThan(NEAR_RIGHT_EDGE_PX)
  })
})

const TEMPLATE_TEXT = formatBuildOrderText(listBuilds().find((build) => build.name === BUILD_LABEL)!)
const RISING_TEXT = TEMPLATE_TEXT.replace(RISING_ANCHOR, `${RISING_ANCHOR}\n${RISING_EXTRA}`)
const SHORT_MEMBER_DURATION = 1000
const MEMBER_2 = runKey(2, LINE)
const FIRST_DOTS = `${DOT}[data-series="${LINE}"]`
const SECOND_RINGS = `${RING}[data-series="${MEMBER_2}"]`
const SECOND_DOTS = `${DOT}[data-series="${MEMBER_2}"]`
const FIRST_RINGS = `${RING}[data-series="${LINE}"]`
const member = (page: Page, position: number) => page.locator(`[data-testid="set-member"][data-position="${position}"]`)
const LINE_MARKS =`${FIRST_DOTS}, ${SECOND_RINGS}`
const RING_TIER_ID = 'chart-run-upgrade-tier'

const memberBody = (name: string, durationSeconds: number, text: string) => ({ durationSeconds, buildOrder: { ...buildOrderFrom(text), name } })
const times = (result: SimulationResult) => upgradesOf(result).map((m) => m.at)

interface UpgradeSet {
  setId: string
  results: SimulationResult[]
}

// The members' own runs come from the simulate route, whose reply the set page's runs reproduce.
async function createUpgradeSet(request: APIRequestContext, members: ReturnType<typeof memberBody>[]): Promise<UpgradeSet> {
  const { setId } = await createSetFixture(request, members, uniqueClient('aoe4-units-chart-upgrade-dots'))
  const results: SimulationResult[] = []
  for (const body of members) results.push(await simulateOk<SimulationResult>(request, body.buildOrder, body.durationSeconds, WARM_UP_TIMEOUT_MS))
  return { setId, results }
}

async function expectDrawn(page: Page, filled: number, rings: number) {
  await expect(dotsOf(page, DOT)).toHaveCount(filled)
  await expect(dotsOf(page, RING)).toHaveCount(rings)
}

function expectRising(result: SimulationResult) {
  const [upgrade] = upgradesOf(result)
  const after = result.times.findIndex((t) => t > upgrade.at)
  const lineAt = (i: number) => result.unitsProduced.filter((u) => u.baseId === LINE).reduce((sum, u) => sum + u.counts[i], 0)
  expect(upgradesOf(result)).toHaveLength(1)
  expect(result.times[after - 1], 'the upgrade lies between two samples').toBeLessThan(upgrade.at)
  expect(lineAt(after) - lineAt(after - 1), 'the line rises across the upgrade').toBeGreaterThanOrEqual(1)
}

let unequal: UpgradeSet
let sameText: UpgradeSet
let endsBefore: UpgradeSet
let rising: UpgradeSet

test.describe('AoE4 Units chart upgrade rings and ring tier texts for set members', () => {
  test.beforeAll(async ({ request }) => {
    expect(RISING_TEXT, 'the rising edit changed the template text').not.toBe(TEMPLATE_TEXT)
    unequal = await createUpgradeSet(request, [memberBody('Template run', FULL_DURATION, TEMPLATE_TEXT), memberBody('Edited run', SHORT_MEMBER_DURATION, RISING_TEXT)])
    sameText = await createUpgradeSet(request, [memberBody('Same first', FULL_DURATION, TEMPLATE_TEXT), memberBody('Same second', SHORT_MEMBER_DURATION, TEMPLATE_TEXT)])
    rising = await createUpgradeSet(request, [memberBody('Rising first', FULL_DURATION, RISING_TEXT), memberBody('Rising second', SHORT_MEMBER_DURATION, RISING_TEXT)])
    const longBody = memberBody('Runs long', FULL_DURATION, TEMPLATE_TEXT)
    const longRun = await simulateOk<SimulationResult>(request, longBody.buildOrder, FULL_DURATION, WARM_UP_TIMEOUT_MS)
    const endsEarly = Math.floor(times(longRun)[0] / 5) * 5 - 20
    endsBefore = await createUpgradeSet(request, [memberBody('Ends early', endsEarly, TEMPLATE_TEXT), longBody])
  })

  test('a non-active member draws its upgrades as rings on its own line, and the active member draws filled dots on the bare-key line', async ({ page }) => {
    const [first, second] = unequal.results
    expect(upgradesOf(second).length, 'the second member has an upgrade').toBeGreaterThanOrEqual(1)
    expect(times(second), 'the members upgrade at different times').not.toEqual(times(first))
    await openBuildSetLink(page, unequal.setId)

    const rings = await expectOnLine(page, SECOND_RINGS, upgradesOf(second).length)
    const filled = await expectOnLine(page, FIRST_DOTS, upgradesOf(first).length)
    expect(rings.map((d) => Number(d.at))).toEqual(times(second))
    expect(filled.map((d) => Number(d.at))).toEqual(times(first))
    for (const ring of rings) {
      expect(ring.run).toBe('2')
      expect(ring.fill).toBe(WHITE)
      expect(ring.stroke).toBe(ring.lineStroke)
      expect(ring.dash).toBe(ring.lineDash)
      expect(ring.dash).not.toBe('none')
      expect(ring.r).toBeGreaterThan(Math.max(...filled.map((d) => d.r)))
    }
    for (const dot of filled) expect(dot.fill).toBe(dot.lineStroke)
    await expectDrawn(page, dotMarkers(first).length, dotMarkers(second).length)
    await expect(dotsOf(page, `${DOT}[data-series^="m2:"]`)).toHaveCount(0)
    await expect(dotsOf(page, `${RING}[data-run="1"]`)).toHaveCount(0)
  })

  test('after switching the active member, the new member draws filled dots and the previous one draws rings on the bare-key line', async ({ page }) => {
    const [first, second] = unequal.results
    await openBuildSetLink(page, unequal.setId)
    await expectOnLine(page, SECOND_RINGS, upgradesOf(second).length)
    await member(page, 2).click()
    await expect(member(page, 2)).toHaveAttribute('aria-pressed', 'true')

    const filled = await expectOnLine(page, SECOND_DOTS, upgradesOf(second).length)
    const rings = await expectOnLine(page, FIRST_RINGS, upgradesOf(first).length)
    expect(filled.map((d) => Number(d.at))).toEqual(times(second))
    expect(rings.map((d) => Number(d.at))).toEqual(times(first))
    for (const dot of filled) expect(dot.fill).toBe(dot.lineStroke)
    for (const ring of rings) {
      expect(ring.run).toBe('1')
      expect(ring.fill).toBe(WHITE)
      expect(ring.stroke).toBe(ring.lineStroke)
      expect(ring.dash).toBe('none')
      expect(ring.r).toBeGreaterThan(Math.max(...filled.map((d) => d.r)))
    }
    await expectDrawn(page, dotMarkers(second).length, dotMarkers(first).length)
    await expect(dotsOf(page, FIRST_DOTS)).toHaveCount(0)
    await expect(dotsOf(page, SECOND_RINGS)).toHaveCount(0)
  })

  test('an active member that ends before the upgrade draws no filled dot for it while the longer member still draws its rings', async ({ page }) => {
    const [early, long] = endsBefore.results
    expect(upgradesOf(early), 'the active member ends before the upgrade').toHaveLength(0)
    expect(upgradesOf(long).length, 'the longer member researches the upgrade').toBeGreaterThanOrEqual(1)
    await openBuildSetLink(page, endsBefore.setId)

    await expectOnLine(page, SECOND_RINGS, upgradesOf(long).length)
    await expectDrawn(page, dotMarkers(early).length, dotMarkers(long).length)
    await expect(dotsOf(page, FIRST_DOTS)).toHaveCount(0)
  })

  test('an upgrade between two samples where the line rises is on the line for the active member and for the non-active member', async ({ page }) => {
    const [first, second] = rising.results
    expectRising(first)
    expectRising(second)
    await openBuildSetLink(page, rising.setId)
    await expectOnLine(page, FIRST_DOTS, 1)
    await expectOnLine(page, SECOND_RINGS, 1)
    await member(page, 2).click()
    await expect(member(page, 2)).toHaveAttribute('aria-pressed', 'true')
    await expectOnLine(page, SECOND_DOTS, 1)
    await expectOnLine(page, FIRST_RINGS, 1)
  })

  test('hiding Longbowman in the series legend removes both members lines, dots and rings, and showing it brings them back', async ({ page }) => {
    const [first, second] = unequal.results
    await openBuildSetLink(page, unequal.setId)
    await expectDrawn(page, dotMarkers(first).length, dotMarkers(second).length)
    await expect(lineOf(page, LINE)).toHaveCount(1)
    await expect(lineOf(page, MEMBER_2)).toHaveCount(1)

    await legendItem(page, LINE).click()
    await expect(legendItem(page, LINE)).toHaveAttribute('aria-pressed', 'false')
    await expect(lineOf(page, LINE)).toHaveCount(0)
    await expect(lineOf(page, MEMBER_2)).toHaveCount(0)
    await expect(dotsOf(page, LINE_MARKS)).toHaveCount(0)
    await expectDrawn(page, dotMarkers(first).length - upgradesOf(first).length, dotMarkers(second).length - upgradesOf(second).length)

    await legendItem(page, LINE).click()
    await expect(lineOf(page, LINE)).toHaveCount(1)
    await expect(lineOf(page, MEMBER_2)).toHaveCount(1)
    await expectDrawn(page, dotMarkers(first).length, dotMarkers(second).length)
  })

  test('hiding the unit-tier markers removes their vertical lines and leaves every dot and ring drawn', async ({ page }) => {
    const [first, second] = unequal.results
    await openBuildSetLink(page, unequal.setId)
    const tierLines = chart(page).locator('[data-testid="chart-marker"][data-kind="unit-tier"]')
    await expect(tierLines).toHaveCount(upgradesOf(first).length)
    await expectDrawn(page, dotMarkers(first).length, dotMarkers(second).length)

    await markerItem(page, 'unit-tier').click()
    await expect(tierLines).toHaveCount(0)
    await expectDrawn(page, dotMarkers(first).length, dotMarkers(second).length)
  })

  test('the Buildings view and the other charts draw no dots or rings, and Units brings them back', async ({ page }) => {
    const [first, second] = unequal.results
    await openBuildSetLink(page, unequal.setId)
    await expectDrawn(page, dotMarkers(first).length, dotMarkers(second).length)
    await expectNoDotsElsewhere(page)

    await viewOption(page, 'buildings').click()
    await expect(yLabel(page)).toHaveText('Buildings')
    await expectNoDots(page)
    await expectNoDotsElsewhere(page)

    await viewOption(page, 'units').click()
    await expectDrawn(page, dotMarkers(first).length, dotMarkers(second).length)
  })

  test('a zoom window that excludes the upgrade drops every dot and ring, and a window that includes it brings both members back', async ({ page }) => {
    const [first, second] = unequal.results
    const upgrades = [...times(first), ...times(second)]
    await openBuildSetLink(page, unequal.setId)
    await expectDrawn(page, dotMarkers(first).length, dotMarkers(second).length)

    await expectZoomDropsThenRestores(page, upgrades, async () => {
      await expect(dotsOf(page, FIRST_DOTS)).toHaveCount(upgradesOf(first).length)
      await expect(dotsOf(page, SECOND_RINGS)).toHaveCount(upgradesOf(second).length)
    })
  })

  test('members built from the same text draw each ring and filled dot at one point, the ring first in the document and larger', async ({ page }) => {
    const [first, second] = sameText.results
    expect(times(second), 'the upgrade sits at the same time in both members').toEqual(times(first))
    expect(upgradesOf(first).length).toBeGreaterThanOrEqual(1)
    await openBuildSetLink(page, sameText.setId)

    const dots = await expectOnLine(page, LINE_MARKS, upgradesOf(first).length * 2)
    for (const at of times(first)) {
      const ring = dots.find((d) => d.kind === 'chart-run-upgrade-dot' && Number(d.at) === at)!
      const filled = dots.find((d) => d.kind === 'chart-upgrade-dot' && Number(d.at) === at)!
      expect(ring, `a ring at ${at}`).toBeDefined()
      expect(filled, `a filled dot at ${at}`).toBeDefined()
      expect(Math.hypot(ring.cx - filled.cx, ring.cy - filled.cy)).toBeLessThanOrEqual(BOX_TOLERANCE_PX)
      expect(ring.order, 'the ring is drawn before the filled dot').toBeLessThan(filled.order)
      expect(ring.r, 'the ring is larger than the filled dot').toBeGreaterThan(filled.r)
    }
  })

  test('each ring has a fainter tier text naming its tier, inside the plot and clear of its ring', async ({ page }) => {
    const [first, second] = unequal.results
    await openBuildSetLink(page, unequal.setId)
    const total = dotMarkers(first).length + dotMarkers(second).length
    const snapshot = await expectTiers(page, ANY_TIER, ANY_DOT, total)

    const rings = snapshot.texts.filter((t) => t.testId === RING_TIER_ID)
    const filled = snapshot.texts.filter((t) => t.testId === 'chart-upgrade-tier')
    expect(rings).toHaveLength(dotMarkers(second).length)
    expect(filled).toHaveLength(dotMarkers(first).length)
    expect(rings.filter((t) => t.series === MEMBER_2).map((t) => t.text)).toEqual(upgradesOf(second).map((m) => upgradeTierName(m.label, LINE)))
    expect(rings.every((t) => t.series?.startsWith('m2:'))).toBe(true)
    expect(Math.max(...rings.map((t) => t.opacity)), 'every ring text is fainter than every filled text').toBeLessThan(Math.min(...filled.map((t) => t.opacity)))
  })

  test('a ring text and the filled dot text at a shared point do not overlap', async ({ page }) => {
    const [first, second] = sameText.results
    const total = dotMarkers(first).length + dotMarkers(second).length
    await openBuildSetLink(page, sameText.setId)
    await expect
      .poll(async () => {
        const now = await readTiers(chart(page), ANY_TIER, ANY_DOT)
        const textAt = (id: string, m: ChartMarker) => now.texts.find((t) => t.testId === id && t.label === m.label && Number(t.at) === m.at && baseKey(t.series) === m.unit)
        const pairs = upgradesOf(first).map((m) => ({ ring: textAt(RING_TIER_ID, m), filled: textAt('chart-upgrade-tier', m) }))
        return tiersMatchDots(now, total) && pairs.length > 0 && pairs.every(({ ring, filled }) => ring !== undefined && filled !== undefined && !overlap(ring.rect, filled.rect))
      })
      .toBe(true)
  })

  test('hiding the line, zooming past the upgrade and the Buildings view remove the ring texts, and undoing each brings them back', async ({ page }) => {
    const [first, second] = unequal.results
    const total = dotMarkers(first).length + dotMarkers(second).length
    await openBuildSetLink(page, unequal.setId)
    await expectTiers(page, ANY_TIER, ANY_DOT, total)
    await expect(tiersOf(page, RING_TIER)).toHaveCount(dotMarkers(second).length)
    for (const id of CHART_IDS.filter((c) => c !== UNITS)) await expect(chart(page, id).locator(ANY_TIER)).toHaveCount(0)

    await legendItem(page, LINE).click()
    await expect(tiersOf(page, `${RING_TIER}[data-series="${MEMBER_2}"]`)).toHaveCount(0)
    await expect(tiersOf(page, RING_TIER)).toHaveCount(dotMarkers(second).length - upgradesOf(second).length)
    await legendItem(page, LINE).click()
    await expectTiers(page, ANY_TIER, ANY_DOT, total)

    await dragZoom(page, 0.1, 0.4)
    await expect.poll(() => zoomWindow(page)).not.toBeNull()
    const early = (await zoomWindow(page))!
    expect(times(second)[0], 'the upgrade lies after the early window').toBeGreaterThan(early.to)
    await expectNoTiers(page)
    await page.getByTestId('chart-zoom-reset').click()
    await expect.poll(() => zoomWindow(page)).toBeNull()
    await expectTiers(page, ANY_TIER, ANY_DOT, total)

    await viewOption(page, 'buildings').click()
    await expect(yLabel(page)).toHaveText('Buildings')
    await expectNoTiers(page)
    await viewOption(page, 'units').click()
    await expectTiers(page, ANY_TIER, ANY_DOT, total)
  })
})
