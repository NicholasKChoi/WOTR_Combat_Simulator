import { test, expect, type Page } from '@playwright/test'
import { estimateLabelWidth, timeMarkLabel } from '../components/apps/aoe4-build-order/chart-markers'
import { formatMinSec } from '../lib/aoe4-build-order/format-time'
import { listBuilds } from '../lib/aoe4-build-order/builds'
import { CHART_MARKER_KINDS, type SimulationResult } from '../lib/aoe4-build-order/model'
import { RUN_STROKE_DASH } from '../components/apps/aoe4-build-order/chart-rows'
import { CHART_IDS, SIMULATE_PATH, WIDE_VIEWPORT, createSetFixture, openBuildSetLink, openPage, plotPoint, setDurationInPlace, simulateOk, uniqueClient, waitForRun } from './helpers'

const POPULATION = 'chart-population'
const UNITS = 'chart-units-produced'
const UPGRADE_BUILD_LABEL = "ENG Knight/Longbow (King's Palace)"
const MARKED_CHARTS = [UNITS, POPULATION]
const SHORT_RUN_SECONDS = '600'
const LONG_RUN_SECONDS = '1800'
const NEAR_LONG_RUN_SECONDS = '1790'

test.describe.configure({ timeout: 90_000 })
test.use({ viewport: WIDE_VIEWPORT })

const marks = (page: Page, id: string) => page.getByTestId(id).getByTestId('chart-time-mark')
const markLabel = (page: Page, id = POPULATION) => page.getByTestId(id).locator('svg text.recharts-label', { hasText: 'Population cap' })

async function setup(page: Page): Promise<SimulationResult> {
  const response = await waitForRun(page, () => openPage(page))
  expect(response.status()).toBe(200)
  const result = (await response.json()) as SimulationResult
  expect(result.durationSeconds).toBe(1200)
  expect(result.populationCapReachedAt, 'the default build reaches the population cap at 18:15').toBeCloseTo(1095, 0)
  return result
}

async function zoomTo(page: Page, from: number, to: number, id = POPULATION) {
  const start = await plotPoint(page, id, from)
  await page.mouse.move(start.x, start.y)
  await page.mouse.down()
  const end = await plotPoint(page, id, to)
  await page.mouse.move(end.x, end.y, { steps: 5 })
  await page.mouse.up()
  await expect(page.getByTestId(id)).toHaveAttribute('data-zoom-from', /\d+/)
}

const POSITION_TOLERANCE_PX = 1.5

interface MarkLayout {
  count: number
  at: number
  line: number
  label: { left: number; right: number }
  grid: { left: number; right: number; width: number }
}

const readMark = (page: Page): Promise<MarkLayout> =>
  page.getByTestId(POPULATION).evaluate((el) => {
    const lines = el.querySelectorAll('[data-testid="chart-time-mark"]')
    const label = [...el.querySelectorAll('text.recharts-label')].find((text) => text.textContent?.startsWith('Population cap'))
    const grid = el.querySelector('.recharts-cartesian-grid')!.getBoundingClientRect()
    const labelBox = label?.getBoundingClientRect()
    return {
      count: lines.length,
      at: Number(lines[0]?.getAttribute('data-at')),
      line: lines[0]?.getBoundingClientRect().left ?? NaN,
      label: { left: labelBox?.left ?? NaN, right: labelBox?.right ?? NaN },
      grid: { left: grid.left, right: grid.right, width: grid.width },
    }
  })

const zoomWindow = (page: Page) =>
  page.getByTestId(POPULATION).evaluate((el) => ({ from: Number(el.getAttribute('data-zoom-from')), to: Number(el.getAttribute('data-zoom-to')) }))

const axisX = (layout: MarkLayout, at: number, from: number, to: number) => layout.grid.left + (layout.grid.width * (at - from)) / (to - from)

test.describe('AoE4 population cap mark', () => {
  test('Population and Units produced each carry exactly one mark at the API cap time, labelled with its m:ss, and no other chart carries one', async ({ page }) => {
    const result = await setup(page)
    expect(CHART_IDS.at(-1)).toBe(POPULATION)
    await expect(page.getByTestId(POPULATION)).toBeVisible()
    for (const id of MARKED_CHARTS) {
      await expect(marks(page, id)).toHaveCount(1)
      await expect(marks(page, id)).toHaveAttribute('data-at', String(result.populationCapReachedAt))
      await expect(marks(page, id)).toHaveAttribute('data-label', 'Population cap')
      await expect(markLabel(page, id)).toHaveText('Population cap 18:15')
      await expect(marks(page, id)).toHaveAttribute('stroke', '#a52a2a')
      await expect(marks(page, id)).toHaveAttribute('stroke-width', '2')
    }
    for (const id of CHART_IDS.filter((chart) => !MARKED_CHARTS.includes(chart))) await expect(marks(page, id)).toHaveCount(0)
    await expect(page.getByTestId(POPULATION).locator('path[data-series="population"]')).toHaveCount(1)
  })

  test('a run that never reaches the cap draws no mark on any chart, and the mark returns with a longer run', async ({ page }) => {
    await setup(page)
    await waitForRun(page, () => setDurationInPlace(page, SHORT_RUN_SECONDS))
    await expect(page.getByTestId(POPULATION)).toBeVisible()
    for (const id of CHART_IDS) await expect(marks(page, id)).toHaveCount(0)
    await waitForRun(page, () => setDurationInPlace(page, '1200'))
    for (const id of MARKED_CHARTS) await expect(marks(page, id)).toHaveCount(1)
  })

  test('the Units produced chart draws the mark in both its Units and Buildings views', async ({ page }) => {
    const result = await setup(page)
    for (const view of ['buildings', 'units']) {
      await page.getByTestId(UNITS).locator(`[data-testid="chart-view-option"][data-view="${view}"]`).click()
      await expect(page.getByTestId(UNITS).locator(`[data-testid="chart-view-option"][data-view="${view}"]`)).toHaveAttribute('aria-pressed', 'true')
      await expect(marks(page, UNITS)).toHaveCount(1)
      await expect(marks(page, UNITS)).toHaveAttribute('data-at', String(result.populationCapReachedAt))
      await expect(markLabel(page, UNITS)).toHaveText('Population cap 18:15')
    }
  })

  for (const id of MARKED_CHARTS) {
    test(`on ${id}, hiding every marker kind and hovering an entry leave the one mark drawn where it was`, async ({ page }) => {
      await setup(page)
      const mark = marks(page, id)
      const before = await mark.evaluate((el) => el.getBoundingClientRect().left)
      const items = page.getByTestId('chart-marker-legend-item')
      const kinds = await items.evaluateAll((els) => els.map((el) => el.getAttribute('data-kind')))
      expect(kinds.length, 'the build has marker kinds to hide').toBeGreaterThan(1)
      await items.first().hover()
      await expect(mark).toHaveCount(1)
      await expect.poll(() => mark.evaluate((el) => el.getBoundingClientRect().left)).toBe(before)
      for (const kind of kinds) await page.locator(`[data-testid="chart-marker-legend-item"][data-kind="${kind}"]`).click()
      await expect(page.getByTestId(id).getByTestId('chart-marker')).toHaveCount(0)
      await expect(mark).toHaveCount(1)
      await expect(markLabel(page, id)).toHaveText('Population cap 18:15')
      await expect.poll(() => mark.evaluate((el) => el.getBoundingClientRect().left)).toBe(before)
    })
  }

  test('zooming the Units produced chart past the mark hides it there and leaves the Population chart mark, and a reset brings it back', async ({ page }) => {
    await setup(page)
    await zoomTo(page, 0.1, 0.3, UNITS)
    await expect(marks(page, UNITS)).toHaveCount(0)
    await expect(page.getByTestId(POPULATION)).not.toHaveAttribute('data-zoom-from', /.*/)
    await expect(marks(page, POPULATION)).toHaveCount(1)
    await page.getByTestId(UNITS).getByTestId('chart-zoom-reset').click()
    await expect(marks(page, UNITS)).toHaveCount(1)
  })

  test('the Units produced mark adds only its own label: marker label rows, marker lines, series paths and upgrade dots equal the same run without it', async ({ page }) => {
    await setup(page)
    let dropCap = false
    await page.route(`**${SIMULATE_PATH}`, async (route) => {
      const body = (await (await route.fetch()).json()) as SimulationResult
      await route.fulfill({ status: 200, json: dropCap ? { ...body, populationCapReachedAt: null } : body })
    })
    await waitForRun(page, () => page.getByTestId('build-order-select').selectOption({ label: UPGRADE_BUILD_LABEL }))
    const readUnits = () =>
      page.getByTestId(UNITS).evaluate((el) => {
        const all = (selector: string) => [...el.querySelectorAll(selector)]
        return {
          rows: Number(el.getAttribute('data-label-rows')),
          markerLines: all('[data-testid="chart-marker"]').map((line) => line.getAttribute('data-at')),
          paths: all('path[data-series]').map((path) => `${path.getAttribute('data-series')} ${path.getAttribute('d')}`),
          dots: all('[data-testid="chart-upgrade-dot"]').length,
          labels: all('text.recharts-label')
            .map((text) => text.textContent)
            .filter((text) => !text?.startsWith('Population cap')),
          markLabels: all('text.recharts-label').filter((text) => text.textContent?.startsWith('Population cap')).length,
        }
      })
    dropCap = true
    await waitForRun(page, () => setDurationInPlace(page, LONG_RUN_SECONDS))
    await expect(marks(page, UNITS)).toHaveCount(0)
    let without = await readUnits()
    await expect(async () => {
      without = await readUnits()
      expect(without.markerLines.length, 'the run has marker lines on the Units chart').toBeGreaterThan(0)
      expect(without.dots, 'the run has upgrade dots on the Units chart').toBeGreaterThan(0)
    }).toPass()
    dropCap = false
    await waitForRun(page, () => setDurationInPlace(page, NEAR_LONG_RUN_SECONDS))
    await waitForRun(page, () => setDurationInPlace(page, LONG_RUN_SECONDS))
    await expect(marks(page, UNITS)).toHaveCount(1)
    await expect(async () => {
      const withMark = await readUnits()
      expect(withMark.markLabels).toBe(1)
      expect(withMark.rows).toBe(without.rows)
      expect(withMark.markerLines).toEqual(without.markerLines)
      expect(withMark.paths).toEqual(without.paths)
      expect(withMark.dots).toBe(without.dots)
      expect(withMark.labels).toEqual(without.labels)
    }).toPass()
  })

  test('the mark is drawn while its time is inside the zoom window and not once the window ends before it', async ({ page }) => {
    await setup(page)
    await zoomTo(page, 0.8, 0.95)
    await expect(marks(page, POPULATION)).toHaveCount(1)
    await page.getByTestId(POPULATION).getByTestId('chart-zoom-reset').click()
    await expect(page.getByTestId(POPULATION)).not.toHaveAttribute('data-zoom-from', /.*/)
    await expect(marks(page, POPULATION)).toHaveCount(1)
    await zoomTo(page, 0.1, 0.3)
    await expect(marks(page, POPULATION)).toHaveCount(0)
  })

  test('the label stays inside the grid right edge and above the x axis line at 1200, 1280 and 1800 px', async ({ page }) => {
    await setup(page)
    for (const width of [1200, 1280, 1800]) {
      await page.setViewportSize({ width, height: 900 })
      await expect(async () => {
        const box = await page.getByTestId(POPULATION).evaluate((el) => {
          const label = [...el.querySelectorAll('text.recharts-label')].find((text) => text.textContent?.startsWith('Population cap'))!.getBoundingClientRect()
          const grid = el.querySelector('.recharts-cartesian-grid')!.getBoundingClientRect()
          const axis = el.querySelector('.recharts-xAxis .recharts-cartesian-axis-line')!.getBoundingClientRect()
          return { label, grid, axis }
        })
        expect(box.label.right).toBeLessThanOrEqual(box.grid.right)
        expect(box.label.bottom).toBeLessThan(box.axis.top + 1)
      }).toPass()
    }
  })

  test('the Markers control lists exactly the marker kinds in the run and no entry names the population cap', async ({ page }) => {
    const result = await setup(page)
    const present = CHART_MARKER_KINDS.filter((kind) => result.markers.some((marker) => marker.kind === kind))
    expect(present.length, 'the run has marker kinds').toBeGreaterThan(0)
    const items = page.getByTestId('chart-marker-legend-item')
    await expect(items).toHaveCount(present.length)
    const entries = await items.evaluateAll((els) =>
      els.map((el) => ({ kind: el.getAttribute('data-kind'), text: el.textContent ?? '', name: el.getAttribute('aria-label') ?? '' })),
    )
    expect(entries.map((entry) => entry.kind)).toEqual(present)
    for (const entry of entries) expect(`${entry.kind} ${entry.text} ${entry.name}`).not.toMatch(/pop|cap/i)
  })

  test('inside a zoom window containing the cap the line sits at the window axis position and the label right of it', async ({ page }) => {
    const result = await setup(page)
    const cap = result.populationCapReachedAt!
    const label = timeMarkLabel({ at: cap, label: 'Population cap' })
    await expect(async () => {
      const whole = await readMark(page)
      expect(whole.count).toBe(1)
      expect(Math.abs(whole.line - axisX(whole, cap, result.times[0], result.times.at(-1)!))).toBeLessThan(POSITION_TOLERANCE_PX)
    }).toPass()
    await zoomTo(page, 0.78, 0.99)
    const { from, to } = await zoomWindow(page)
    expect(cap, 'the cap time is inside the window').toBeGreaterThan(from)
    expect(cap).toBeLessThan(to)
    expect(to - from, 'the window is shorter than the cap time, so a side judged without its origin would flip left').toBeLessThan(cap)
    await expect(async () => {
      const zoomed = await readMark(page)
      const drawnWidth = zoomed.label.right - zoomed.label.left
      expect(estimateLabelWidth(label), 'the page judges the side with a width wider than the drawn text').toBeGreaterThan(drawnWidth)
      expect(((cap - from) / (to - from)) * zoomed.grid.width + estimateLabelWidth(label), 'the label fits right of the line in the window').toBeLessThanOrEqual(zoomed.grid.width)
      expect(zoomed.count).toBe(1)
      expect(zoomed.at).toBe(cap)
      expect(Math.abs(zoomed.line - axisX(zoomed, cap, from, to))).toBeLessThan(POSITION_TOLERANCE_PX)
      expect(zoomed.label.left).toBeGreaterThanOrEqual(zoomed.line - POSITION_TOLERANCE_PX)
      expect(zoomed.label.right).toBeLessThanOrEqual(zoomed.grid.right)
    }).toPass()
  })

  test('a reset after a zoom window that ends before the cap draws the mark again at its unzoomed position', async ({ page }) => {
    const result = await setup(page)
    const cap = result.populationCapReachedAt!
    const end = result.times.at(-1)!
    await zoomTo(page, 0.1, 0.3)
    const { to } = await zoomWindow(page)
    expect(to, 'the window ends before the cap time').toBeLessThan(cap)
    await expect(marks(page, POPULATION)).toHaveCount(0)
    await page.getByTestId(POPULATION).getByTestId('chart-zoom-reset').click()
    await expect(page.getByTestId(POPULATION)).not.toHaveAttribute('data-zoom-from', /.*/)
    await expect(async () => {
      const layout = await readMark(page)
      expect(layout.count).toBe(1)
      expect(layout.at).toBe(cap)
      expect(Math.abs(layout.line - axisX(layout, cap, result.times[0], end))).toBeLessThan(POSITION_TOLERANCE_PX)
    }).toPass()
  })

  test('a pointer-down on the mark label and a drag shows a zoom selection, and releasing it zooms the chart', async ({ page }) => {
    await setup(page)
    const chart = page.getByTestId(POPULATION)
    await markLabel(page).scrollIntoViewIfNeeded()
    await expect(chart).not.toHaveAttribute('data-zoom-from', /.*/)
    let point = { x: 0, y: 0 }
    await expect(async () => {
      const found = await readMark(page)
      const box = await markLabel(page).evaluate((el) => {
        const { left, right, top, bottom } = el.getBoundingClientRect()
        return { left, right, top, bottom }
      })
      expect(box.left, 'the label is inside the plot').toBeGreaterThanOrEqual(found.grid.left)
      expect(box.right).toBeLessThanOrEqual(found.grid.right)
      point = { x: (box.left + box.right) / 2, y: (box.top + box.bottom) / 2 }
    }).toPass()
    await page.mouse.move(point.x, point.y)
    await page.mouse.down()
    await page.mouse.move(point.x - 200, point.y, { steps: 5 })
    await expect(chart.getByTestId('chart-zoom-selection')).toBeVisible()
    await page.mouse.up()
    await expect(chart).toHaveAttribute('data-zoom-from', /\d+/)
  })
})

interface CapMember {
  name: string
  cap: number | null
}

interface CapLayout {
  marks: { run: number; at: number; dash: string | null; left: number; title: string | null }[]
  labels: { text: string; left: number; right: number }[]
}

const readCapLayout = (page: Page, id: string): Promise<CapLayout> =>
  page.getByTestId(id).evaluate((el) => ({
    marks: [...el.querySelectorAll('[data-testid="chart-time-mark"]')]
      .map((n) => ({
        run: Number(n.getAttribute('data-run')),
        at: Number(n.getAttribute('data-at')),
        dash: n.getAttribute('stroke-dasharray'),
        left: n.getBoundingClientRect().left,
        title: n.parentElement!.querySelector('title')?.textContent ?? null,
      }))
      .sort((a, b) => a.run - b.run),
    labels: [...el.querySelectorAll('text.recharts-label')]
      .filter((text) => text.textContent?.startsWith('Population cap'))
      .map((text) => ({ text: text.textContent ?? '', left: text.getBoundingClientRect().left, right: text.getBoundingClientRect().right })),
  }))

const windowOf = (page: Page, id: string) => page.getByTestId(id).evaluate((el) => ({ from: Number(el.getAttribute('data-zoom-from')), to: Number(el.getAttribute('data-zoom-to')) }))
const memberButton = (page: Page, position: number) => page.locator(`[data-testid="set-member"][data-position="${position}"]`)

test.describe('AoE4 population cap marks of a set', () => {
  let setId: string
  let members: CapMember[]
  // A mark's label sits against its line; the line's box is a stroke wide.
  const LABEL_GAP_PX = 4

  const capped = () => members.flatMap((member, i) => (member.cap === null ? [] : [{ run: i + 1, at: member.cap, dash: RUN_STROKE_DASH[(i + 1) as 1 | 2 | 3] ?? null }]))
  const titleOf = (position: number) => `${timeMarkLabel({ at: members[position - 1].cap!, label: 'Population cap' })} (${position}. ${members[position - 1].name})`
  const markedRuns = (layout: CapLayout) => layout.marks.map(({ run, at, dash }) => ({ run, at, dash }))

  test.beforeAll(async ({ request }) => {
    const bodies = ['ENG 1TC', 'ENG Spear/Longbow into MAA/Crossbow', "ENG Knight/Longbow (King's Palace)"].map((name) => ({ buildOrder: listBuilds().find((build) => build.name === name)!, durationSeconds: 1200 }))
    setId = (await createSetFixture(request, bodies, uniqueClient('aoe4-population-cap-mark'))).setId
    members = await Promise.all(
      bodies.map(async (body) => ({ name: body.buildOrder.name, cap: (await simulateOk<SimulationResult>(request, body.buildOrder, 1200)).populationCapReachedAt })),
    )
  })

  async function openSet(page: Page, active = 1) {
    expect(members[0].cap, 'the first member reaches the cap').not.toBeNull()
    expect(members[1].cap, 'the second member reaches the cap').not.toBeNull()
    expect(members[0].cap, 'the two caps are at different times').not.toBe(members[1].cap)
    expect(members[2].cap, 'the third member never reaches the cap').toBeNull()
    await openBuildSetLink(page, setId)
    await expect(page.getByTestId('set-member')).toHaveCount(3)
    for (const id of MARKED_CHARTS) await expect.poll(async () => markedRuns(await readCapLayout(page, id))).toEqual(capped())
    if (active !== 1) {
      await memberButton(page, active).click()
      await expect(memberButton(page, active)).toHaveAttribute('aria-pressed', 'true')
    }
  }

  test('Population and Units produced carry one mark per member that reached the cap, at that member own cap time and in its dash, and no other chart carries one', async ({ page }) => {
    await openSet(page)
    for (const id of MARKED_CHARTS) await expect(marks(page, id)).toHaveCount(2)
    for (const id of CHART_IDS.filter((chart) => !MARKED_CHARTS.includes(chart))) await expect(marks(page, id)).toHaveCount(0)
    await expect(page.getByTestId(POPULATION).locator('[data-testid="chart-time-mark"][data-run="3"]')).toHaveCount(0)
  })

  test('only the active member mark is labelled, the others carry a hover title naming their member, and the label follows a switch of the active member', async ({ page }) => {
    await openSet(page)
    const expectLabelOn = async (active: number, other: number) => {
      for (const id of MARKED_CHARTS) {
        await expect(async () => {
          const layout = await readCapLayout(page, id)
          const line = layout.marks.find((mark) => mark.run === active)!
          expect(layout.labels.map((label) => label.text)).toEqual([timeMarkLabel({ at: members[active - 1].cap!, label: 'Population cap' })])
          const [label] = layout.labels
          expect(Math.min(Math.abs(label.left - line.left), Math.abs(label.right - line.left))).toBeLessThanOrEqual(LABEL_GAP_PX)
          expect(line.title, 'the labelled mark has no title').toBeNull()
          expect(layout.marks.find((mark) => mark.run === other)!.title).toBe(titleOf(other))
        }).toPass()
      }
    }
    await expectLabelOn(1, 2)
    await memberButton(page, 2).click()
    await expect(memberButton(page, 2)).toHaveAttribute('aria-pressed', 'true')
    await expectLabelOn(2, 1)
  })

  for (const id of MARKED_CHARTS) {
    test(`on ${id}, hiding every marker kind, hovering a Markers entry and switching the member leave every mark where it was`, async ({ page }) => {
      await openSet(page)
      const placed = async () => (await readCapLayout(page, id)).marks.map(({ run, at, left }) => ({ run, at, left }))
      const before = await placed()
      expect(before).toHaveLength(2)
      const items = page.getByTestId('chart-marker-legend-item')
      const kinds = await items.evaluateAll((els) => els.map((el) => el.getAttribute('data-kind')))
      expect(kinds.length, 'the active member has marker kinds to hide').toBeGreaterThan(1)
      await items.first().hover()
      await expect(items.first()).toHaveAttribute('data-active', 'true')
      await expect.poll(placed).toEqual(before)
      for (const kind of kinds) await page.locator(`[data-testid="chart-marker-legend-item"][data-kind="${kind}"]`).click()
      await expect(page.getByTestId(id).getByTestId('chart-marker')).toHaveCount(0)
      await expect.poll(placed).toEqual(before)
      await memberButton(page, 2).click()
      await expect(memberButton(page, 2)).toHaveAttribute('aria-pressed', 'true')
      await expect(page.getByTestId(id).getByTestId('chart-marker')).toHaveCount(0)
      await expect.poll(placed).toEqual(before)
    })
  }

  test('each mark follows the zoom window on its own cap time, the unzoomed chart keeps all of them, and a reset draws them all again', async ({ page }) => {
    await openSet(page)
    const runsIn = async (id: string) => (await readCapLayout(page, id)).marks.map((mark) => mark.run)
    for (const [from, to, expected] of [[0.833, 0.933, [1]], [0.925, 0.99, [2]]] as const) {
      await zoomTo(page, from, to, UNITS)
      const shown = await windowOf(page, UNITS)
      expect(capped().filter((c) => c.at >= shown.from && c.at <= shown.to).map((c) => c.run), 'the window holds one member cap time and not the other').toEqual(expected)
      await expect.poll(() => runsIn(UNITS)).toEqual(expected)
      await expect(page.getByTestId(POPULATION)).not.toHaveAttribute('data-zoom-from', /.*/)
      expect(await runsIn(POPULATION)).toEqual([1, 2])
      await page.getByTestId(UNITS).getByTestId('chart-zoom-reset').click()
      await expect.poll(() => runsIn(UNITS)).toEqual([1, 2])
    }
  })

  test('with an active member that never reached the cap, the marks of the members that did are drawn on both charts and none is labelled', async ({ page }) => {
    await openSet(page, 3)
    for (const id of MARKED_CHARTS) {
      await expect(async () => {
        const layout = await readCapLayout(page, id)
        expect(markedRuns(layout)).toEqual(capped())
        expect(layout.labels).toEqual([])
        expect(layout.marks.map((mark) => mark.title)).toEqual([titleOf(1), titleOf(2)])
      }).toPass()
    }
  })
})
