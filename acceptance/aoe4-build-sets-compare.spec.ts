import { expect, type Page } from '@playwright/test'
import { AOE4_PAGE, createSetFixture, gatedTest, holdNextSimulate, setMemberBody, uniqueClient, type SetFixture } from './helpers'

const test = gatedTest('aoe4-build-sets-compare')
test.describe.configure({ timeout: 120_000 })

const POPULATION = 'chart-population'
const FIRST = setMemberBody('Compare first', 300, 2)
const SECOND = setMemberBody('Compare second', 420, 5)

let twoMembers: SetFixture
let oneMember: SetFixture

test.beforeAll(async ({ request }) => {
  const client = uniqueClient('aoe4-build-sets-compare-fixture')
  twoMembers = await createSetFixture(request, [FIRST, SECOND], client)
  oneMember = await createSetFixture(request, [FIRST], client)
})

const status = (page: Page) => page.getByTestId('auto-run-status')
const lines = (page: Page, key: string) => page.getByTestId(POPULATION).locator(`path[data-series="${key}"]`)
const member = (page: Page, position: number) => page.locator(`[data-testid="set-member"][data-position="${position}"]`)

async function openSet(page: Page, setId: string) {
  await page.goto(`${AOE4_PAGE}?s=${setId}`)
  await expect(status(page)).toHaveAttribute('data-status', 'current')
}

async function expectBothDrawn(page: Page) {
  await expect(lines(page, 'population')).toHaveCount(1)
  await expect(lines(page, 'm2:population')).toHaveCount(1)
}

test('a two-member set draws a run-keyed line beside the bare-key line and a run legend item per member', async ({ page }) => {
  await openSet(page, twoMembers.setId)
  await expectBothDrawn(page)
  const legend = page.getByTestId(POPULATION).getByTestId('chart-run-legend-item')
  await expect(legend).toHaveText(['1. Compare first', '2. Compare second'])
})

test('a one-member set draws bare keys and no run legend', async ({ page }) => {
  await openSet(page, oneMember.setId)
  await expect(lines(page, 'population')).toHaveCount(1)
  await expect(page.getByTestId(POPULATION).locator('path[data-series^="m"]')).toHaveCount(0)
  await expect(page.getByTestId('chart-run-legend')).toHaveCount(0)
})

test('switching the active member keeps both members drawn', async ({ page }) => {
  await openSet(page, twoMembers.setId)
  await expectBothDrawn(page)
  await member(page, 2).click()
  await expect(member(page, 2)).toHaveAttribute('aria-pressed', 'true')
  await expect(status(page)).toHaveAttribute('data-status', 'current')
  await expectBothDrawn(page)
})

test('switching to a member whose run is held draws that member once when it lands', async ({ page }) => {
  const release = await holdNextSimulate(page, SECOND.durationSeconds)
  await openSet(page, twoMembers.setId)
  await expect(lines(page, 'population')).toHaveCount(1)
  await expect(lines(page, 'm2:population')).toHaveCount(0)

  await member(page, 2).click()
  await expect(member(page, 2)).toHaveAttribute('aria-pressed', 'true')
  release()
  await expect(status(page)).toHaveAttribute('data-status', 'current')
  await expectBothDrawn(page)
})
