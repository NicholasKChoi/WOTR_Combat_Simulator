import { expect, type Page, type Request } from '@playwright/test'
import { CIV_IDS, CIV_NAMES, type CivId } from '../lib/aoe4-build-order/model'
import {
  AOE4_PAGE,
  buildOrderFrom,
  createNamedFixture,
  createSetAs,
  expectInvalidNoRun,
  gatedTest,
  isSimulatePost,
  openBuildSetLink,
  openPage,
  openSavedBuild,
  postBuild,
  postSimulate,
  saveBody,
  saveCopy,
  switchToMember,
  uniqueClient,
  waitForRun,
  WARM_UP_TIMEOUT_MS,
} from './helpers'

const test = gatedTest('aoe4-civ')
test.describe.configure({ timeout: 120_000 })

const SHARED_TEXT = ['start -> sheep', 'produce villager from capital-town-center'].join('\n')
const ABBASID_STEPS = ['start -> sheep', '@0:00 build house-of-wisdom from sheep'].join('\n')
const ABBASID_TEXT = `civ: abbasid\n${ABBASID_STEPS}`
const SHARED_ABBASID_TEXT = `civ: abbasid\n${SHARED_TEXT}`
const [ENGLISH, ABBASID] = CIV_IDS
const NAME = (civ: CivId) => CIV_NAMES[civ]

const civSelect = (page: Page) => page.getByTestId('civ-select')
const textarea = (page: Page) => page.getByTestId('build-order-text')
const issues = (page: Page) => page.getByTestId('build-order-issue')
const postedCiv = (r: Request): unknown => r.postDataJSON()?.buildOrder?.civ

function trackSimulatePosts(page: Page): Request[] {
  const posts: Request[] = []
  page.on('request', (r) => {
    if (isSimulatePost(r)) posts.push(r)
  })
  return posts
}

const expectResultsShown = (page: Page) => expect(page.getByTestId('chart-population')).toBeVisible()

async function expectEnglishText(page: Page, text: string) {
  await expect(civSelect(page)).toHaveValue(ENGLISH)
  await expect(textarea(page)).toHaveValue(text)
}

async function chooseCiv(page: Page, civ: CivId): Promise<Request> {
  return (await waitForRun(page, () => civSelect(page).selectOption({ label: NAME(civ) }))).request()
}

test.beforeAll(async ({ request }) => {
  const client = uniqueClient('aoe4-civ-warm-up')
  const order = buildOrderFrom(ABBASID_TEXT)
  const response = await postSimulate(request, { buildOrder: order, inputs: { durationSeconds: 300 } }, WARM_UP_TIMEOUT_MS)
  expect(response.status(), await response.text()).toBe(200)
  await postBuild(request, { buildOrder: order, durationSeconds: 300 }, client, WARM_UP_TIMEOUT_MS)
})

test('choosing a civ rewrites the civ line, keeps the steps and runs on that civ', async ({ page }) => {
  await openPage(page)
  await waitForRun(page, () => textarea(page).fill(SHARED_TEXT))
  await expectEnglishText(page, SHARED_TEXT)

  const abbasidRun = await chooseCiv(page, ABBASID)
  expect(postedCiv(abbasidRun)).toBe('abbasid')
  await expect(civSelect(page)).toHaveValue(ABBASID)
  await expect(textarea(page)).toHaveValue(SHARED_ABBASID_TEXT)
  await expectResultsShown(page)

  const englishRun = await chooseCiv(page, ENGLISH)
  expect(postedCiv(englishRun)).toBe('english')
  await expectEnglishText(page, SHARED_TEXT)
  await expectResultsShown(page)
})

test('an id only the Abbasid have is an issue under English with no run, and choosing Abbasid clears it', async ({ page }) => {
  await openPage(page)
  await textarea(page).fill(ABBASID_STEPS)
  await expectInvalidNoRun(page)
  await expectEnglishText(page, ABBASID_STEPS)
  await expect(issues(page).filter({ hasText: 'house-of-wisdom' })).toHaveCount(1)

  await waitForRun(page, async () => {
    await civSelect(page).selectOption({ label: NAME(ABBASID) })
    await expect(issues(page)).toHaveCount(0)
  })
  await expectResultsShown(page)
})

test('a copy saved as Abbasid reopens by ?n= as Abbasid', async ({ page }) => {
  await openPage(page)
  await waitForRun(page, () => textarea(page).fill(SHARED_TEXT))
  await chooseCiv(page, ABBASID)
  const { created } = await saveCopy(page)

  const fresh = await page.context().newPage()
  const reopened = await waitForRun(fresh, () => fresh.goto(`${AOE4_PAGE}?n=${created.id}`))
  expect(postedCiv(reopened.request())).toBe('abbasid')
  await expect(civSelect(fresh)).toHaveValue(ABBASID)
  expect(await textarea(fresh).inputValue()).toMatch(/^civ: abbasid\n/)
  await expectResultsShown(fresh)
})

test('an API build with civ abbasid opens by ?b= as Abbasid', async ({ page, request, client }) => {
  const saved = await postBuild(request, { buildOrder: buildOrderFrom(SHARED_ABBASID_TEXT), durationSeconds: 300 }, client)
  expect(saved.status(), await saved.text()).toBeLessThan(300)
  const posts = trackSimulatePosts(page)

  await openSavedBuild(page, (await saved.json()).id)
  expect(posts.map(postedCiv)).toEqual(['abbasid'])
  await expect(civSelect(page)).toHaveValue(ABBASID)
  await expectResultsShown(page)
})

test('a set of an English and an Abbasid build runs both, locks the civ select and shows the active member civ', async ({ page, request, client }) => {
  const english = await createNamedFixture(request, saveBody(`English ${client}`), client)
  const abbasid = await createNamedFixture(request, { ...saveBody(`Abbasid ${client}`), buildOrder: { ...buildOrderFrom(ABBASID_TEXT), name: `Abbasid ${client}` } }, client)
  const set = await createSetAs(request, [english.id, abbasid.id], client)
  const posts = trackSimulatePosts(page)

  await openBuildSetLink(page, set.id)
  await expect(page.getByTestId('chart-population').getByTestId('chart-run-legend-item')).toHaveCount(2)
  expect(posts.map(postedCiv).sort()).toEqual(['abbasid', 'english'])
  await expect(civSelect(page)).toBeDisabled()
  await expect(civSelect(page)).toHaveValue(ENGLISH)

  await switchToMember(page, 2)
  await expect(civSelect(page)).toHaveValue(ABBASID)
})

test('the civ select is labelled Civ and next in the tab order after the Build select, and an arrow key changes the civ and runs', async ({ page }) => {
  await openPage(page)
  await waitForRun(page, () => textarea(page).fill(SHARED_TEXT))
  await expect(page.getByRole('combobox', { name: 'Civ', exact: true })).toHaveAttribute('data-testid', 'civ-select')
  await expectEnglishText(page, SHARED_TEXT)

  await page.getByTestId('build-order-select').focus()
  await page.keyboard.press('Tab')
  await expect(civSelect(page)).toBeFocused()

  const run = await waitForRun(page, () => page.keyboard.press('ArrowDown'))
  expect(postedCiv(run.request())).toBe('abbasid')
  await expect(civSelect(page)).toHaveValue(ABBASID)
  await expect(textarea(page)).toHaveValue(SHARED_ABBASID_TEXT)
})
