import { expect, type Locator, type Page } from '@playwright/test'
import knightLongbow from '../data/aoe4-build-order/builds/english-knight-longbow.json'
import type { SimulationResult } from '../lib/aoe4-build-order/model'
import { WARM_UP_TIMEOUT_MS, WIDE_VIEWPORT, createSetFixture, gatedTest, openBuildSetLink, simulateOk, uniqueClient, type SetFixture } from './helpers'

const test = gatedTest('aoe4-set-active-member-upgrade-dots')
test.describe.configure({ timeout: 120_000 })
test.use({ viewport: WIDE_VIEWPORT })

const UNITS = 'chart-units-produced'
const LINE = 'longbowman'
const DURATION = 1200
const ON_LINE_PX = 1.5
const SAMPLE_STEP = 0.5
const ANCHOR = { action: 'research', tech: 'iron-undermesh' }
const EXTRA = Array.from({ length: 12 }, () => ({ action: 'produce', producer: 'archery-range', unit: 'longbowman' }))

const anchorAt = knightLongbow.steps.findIndex((step) => 'tech' in step && step.tech === ANCHOR.tech)
// Member n queues 6 * (n - 1) extra longbowmen, so its upgrade lands later than every lower member's.
const memberBody = (n: number) => ({
    durationSeconds: DURATION,
    buildOrder: { ...knightLongbow, name: `Set dots ${n}`, steps: [...knightLongbow.steps.slice(0, anchorAt), ...EXTRA.slice(0, 6 * (n - 1)), ...knightLongbow.steps.slice(anchorAt)] },
})

let twoMembers: SetFixture
let threeMembers: SetFixture
let upgradeAt: Record<number, number>

test.beforeAll(async ({ request }) => {
    const client = uniqueClient('aoe4-set-active-member-upgrade-dots-fixture')
    const bodies = [1, 2, 3].map(memberBody)
    twoMembers = await createSetFixture(request, bodies.slice(0, 2), client)
    threeMembers = await createSetFixture(request, bodies, client)
    const results = await Promise.all(bodies.map((body) => simulateOk<SimulationResult>(request, body.buildOrder, DURATION, WARM_UP_TIMEOUT_MS)))
    const upgrades = results.map((result) => result.markers.filter((m) => m.unit === LINE))
    for (const [i, found] of upgrades.entries()) expect(found, `member ${i + 1} has one longbowman upgrade`).toHaveLength(1)
    upgradeAt = Object.fromEntries(upgrades.map(([upgrade], i) => [i + 1, upgrade.at]))
    expect(new Set(Object.values(upgradeAt)).size, 'the members\' upgrades land at different times').toBe(3)
})

const chart = (page: Page) => page.getByTestId(UNITS)
const member = (page: Page, position: number) => page.locator(`[data-testid="set-member"][data-position="${position}"]`)
const lineKey = (position: number) => (position === 1 ? LINE : `m${position}:${LINE}`)

interface DotReading {
    series: string | null
    run: string | null
    at: number
    distance: number
    order: number
}

interface Snapshot {
    filled: DotReading[]
    rings: DotReading[]
    tiers: { series: string | null; at: number }[]
    runTiers: { series: string | null; run: string | null; at: number }[]
}

// Dots, rings, texts and the lines they sit on are read in one evaluate, so a redraw cannot split them.
function readSnapshot(root: Locator): Promise<Snapshot> {
    return root.evaluate(
        (el, step) => {
            const distanceToLine = (series: string | null, cx: number, cy: number) => {
                const path = el.querySelector<SVGPathElement>(`path[data-series="${series}"]`)
                if (!path) return Infinity
                let best = Infinity
                const length = path.getTotalLength()
                for (let at = 0; at <= length; at += step) {
                    const point = path.getPointAtLength(at)
                    best = Math.min(best, Math.hypot(point.x - cx, point.y - cy))
                }
                return best
            }
            const dots = [...el.querySelectorAll('[data-testid="chart-upgrade-dot"], [data-testid="chart-run-upgrade-dot"]')]
            const read = (testId: string) =>
                dots
                    .filter((dot) => dot.getAttribute('data-testid') === testId)
                    .map((dot) => ({
                        series: dot.getAttribute('data-series'),
                        run: dot.getAttribute('data-run'),
                        at: Number(dot.getAttribute('data-at')),
                        distance: distanceToLine(dot.getAttribute('data-series'), Number(dot.getAttribute('cx')), Number(dot.getAttribute('cy'))),
                        order: dots.indexOf(dot),
                    }))
            const texts = (testId: string) =>
                [...el.querySelectorAll(`[data-testid="${testId}"]`)].map((text) => ({ series: text.getAttribute('data-series'), run: text.getAttribute('data-run'), at: Number(text.getAttribute('data-at')) }))
            return {
                filled: read('chart-upgrade-dot'),
                rings: read('chart-run-upgrade-dot'),
                tiers: texts('chart-upgrade-tier').map(({ series, at }) => ({ series, at })),
                runTiers: texts('chart-run-upgrade-tier'),
            }
        },
        SAMPLE_STEP,
    )
}

// The active member's one dot is filled and every other member's one dot is a ring, each with its tier text, each on its own line at
// its own upgrade time. Filled sits above every ring in document order, and the rings run from the highest position to the lowest.
function arrangementHolds(snapshot: Snapshot, active: number, members: number): boolean {
    const others = [1, 2, 3].slice(0, members).filter((position) => position !== active).reverse()
    const sitsOnLine = (dot: DotReading, position: number) => dot.series === lineKey(position) && dot.at === upgradeAt[position] && dot.distance <= ON_LINE_PX
    const [filled] = snapshot.filled
    if (snapshot.filled.length !== 1 || snapshot.rings.length !== others.length) return false
    const ringsOrdered = [...snapshot.rings].sort((a, b) => a.order - b.order)
    return (
        sitsOnLine(filled, active) &&
        ringsOrdered.every((ring, i) => sitsOnLine(ring, others[i]) && ring.run === String(others[i]) && ring.order < filled.order) &&
        snapshot.tiers.length === 1 &&
        snapshot.tiers[0].series === lineKey(active) &&
        snapshot.tiers[0].at === upgradeAt[active] &&
        snapshot.runTiers.length === others.length &&
        others.every((position) => snapshot.runTiers.some((text) => text.series === lineKey(position) && text.run === String(position) && text.at === upgradeAt[position]))
    )
}

async function expectArrangement(page: Page, active: number, members: number) {
    await expect(member(page, active)).toHaveAttribute('aria-pressed', 'true')
    await expect.poll(async () => arrangementHolds(await readSnapshot(chart(page)), active, members), { message: `member ${active} of ${members} active: one filled dot, a ring for each other member` }).toBe(true)
}

async function switchThrough(page: Page, setId: string, members: number, positions: readonly number[]) {
    await openBuildSetLink(page, setId)
    await expectArrangement(page, 1, members)
    for (const position of positions) {
        await member(page, position).click()
        await expectArrangement(page, position, members)
    }
}

test('switching a two-member set to the other member and back redraws the new active member\u2019s filled dot and the other member\u2019s ring, each with its tier text', async ({ page }) => {
    await switchThrough(page, twoMembers.setId, 2, [2, 1])
})

test('switching a three-member set through every pair of members keeps one filled dot and a ring for each other member', async ({ page }) => {
    await switchThrough(page, threeMembers.setId, 3, [3, 2, 1, 3, 1, 2, 3, 2, 1])
})
