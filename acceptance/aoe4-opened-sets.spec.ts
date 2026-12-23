import { expect, type Page } from '@playwright/test'
import { listBuilds } from '../lib/aoe4-build-order/builds'
import { MY_SETS_STORAGE_KEY } from '../components/apps/aoe4-build-order/my-sets-storage'
import { OPENED_SETS_STORAGE_KEY } from '../components/apps/aoe4-build-order/opened-sets-storage'
import { AOE4_PAGE, EDITED_COPY_TEXT, FIXTURE_SET_NAME, createSetFixture, gatedTest, memberPicker, openBuildSetLink, openPage, saveBody, setMemberBody, switchToMember, waitForRun } from './helpers'

const test = gatedTest('aoe4-opened-sets')
test.describe.configure({ timeout: 120_000 })

const TEMPLATE = listBuilds()[0]
const MISSING_ID = 'MMMMMMMMMMMMMMMMMMMMMM'
const MEMBERS = [setMemberBody('Alpha build', 300, 2), setMemberBody('Bravo build', 360, 3)]
const SHARED_LABEL = `${FIXTURE_SET_NAME} (shared)`

const select = (page: Page) => page.getByTestId('build-order-select')
const buildSets = (page: Page) => select(page).locator('optgroup[label="Build sets"] option')
const checkedOption = (page: Page) => select(page).locator('option:checked')
const forgetButton = (page: Page) => page.getByTestId('forget-set')
const loadError = (page: Page) => page.getByTestId('saved-build-error')
const status = (page: Page) => page.getByTestId('auto-run-status')

const openedEntry = (id: string, name: string) => ({ id, name, openedAt: '2026-12-01T00:00:00.000Z' })
const mySetEntry = (id: string, name: string, editSecret: string) => ({ id, name, editSecret, revision: 1, updatedAt: '2026-12-01T00:00:00.000Z' })

const seedStorage = (page: Page, key: string, sets: unknown[]) =>
  page.addInitScript(([storageKey, raw]) => window.localStorage.setItem(storageKey, raw), [key, JSON.stringify({ version: 1, sets })])

const storedOpened = (page: Page): Promise<{ id: string; name: string }[] | null> =>
  page.evaluate((key) => {
    const raw = window.localStorage.getItem(key)
    return raw === null ? null : JSON.parse(raw).sets
  }, OPENED_SETS_STORAGE_KEY)

const storedOpenedIds = async (page: Page): Promise<string[]> => ((await storedOpened(page)) ?? []).map((entry) => entry.id)

test.describe('opened sets', () => {
  test('a set opened by link is listed after a reload without the link, opens from the select, and is stored once with its name', async ({ page, request }) => {
    const fixture = await createSetFixture(request, MEMBERS)
    await openBuildSetLink(page, fixture.setId)
    await expect.poll(() => storedOpened(page)).toMatchObject([{ id: fixture.setId, name: FIXTURE_SET_NAME }])

    await openPage(page)
    await expect(buildSets(page)).toHaveText([SHARED_LABEL])
    await expect(checkedOption(page)).not.toHaveText(SHARED_LABEL)
    await select(page).selectOption(`set:${fixture.setId}`)
    await expect(memberPicker(page)).toBeVisible()
    await expect(checkedOption(page)).toHaveText(SHARED_LABEL)
    await expect.poll(() => new URL(page.url()).search).toBe(`?s=${fixture.setId}`)
    expect(await storedOpenedIds(page)).toEqual([fixture.setId])
  })

  test('a set this browser owns is not remembered when opened by link', async ({ page, request }) => {
    const fixture = await createSetFixture(request, MEMBERS)
    await seedStorage(page, MY_SETS_STORAGE_KEY, [mySetEntry(fixture.setId, FIXTURE_SET_NAME, fixture.editSecret)])
    await openBuildSetLink(page, fixture.setId)
    await expect(checkedOption(page)).toHaveText(FIXTURE_SET_NAME)
    expect(await storedOpened(page)).toBeNull()
    await expect(forgetButton(page)).toHaveCount(0)
  })

  test('a set in both the opened list and My sets is listed once, without (shared)', async ({ page, request }) => {
    const fixture = await createSetFixture(request, MEMBERS)
    await seedStorage(page, MY_SETS_STORAGE_KEY, [mySetEntry(fixture.setId, FIXTURE_SET_NAME, fixture.editSecret)])
    await page.addInitScript(([key, raw]) => window.localStorage.setItem(key, raw), [OPENED_SETS_STORAGE_KEY, JSON.stringify({ version: 1, sets: [openedEntry(fixture.setId, FIXTURE_SET_NAME)] })])
    await openPage(page)
    await expect(buildSets(page)).toHaveText([FIXTURE_SET_NAME])
  })

  test('Forget removes the stored entry at once, hides the control, keeps the set open and drops it from the select once another entry is chosen', async ({ page, request }) => {
    const fixture = await createSetFixture(request, MEMBERS)
    await openBuildSetLink(page, fixture.setId)
    await expect(forgetButton(page)).toBeVisible()
    await switchToMember(page, 2)
    await forgetButton(page).click()

    await expect.poll(() => storedOpenedIds(page)).toEqual([])
    await expect(forgetButton(page)).toHaveCount(0)
    await expect(checkedOption(page)).toHaveText(SHARED_LABEL)
    await expect(memberPicker(page)).toHaveValue('2')
    await expect(select(page)).toBeFocused()
    expect(new URL(page.url()).search).toBe(`?s=${fixture.setId}`)

    await select(page).selectOption(`template:${TEMPLATE.name}`)
    await expect(buildSets(page)).toHaveCount(0)
    await openPage(page)
    await expect(buildSets(page)).toHaveCount(0)
  })

  test('Forget is not shown for a template or for a set this browser owns', async ({ page, request }) => {
    const fixture = await createSetFixture(request, MEMBERS)
    await seedStorage(page, MY_SETS_STORAGE_KEY, [mySetEntry(fixture.setId, FIXTURE_SET_NAME, fixture.editSecret)])
    await openPage(page)
    await expect(forgetButton(page)).toHaveCount(0)
    await select(page).selectOption(`set:${fixture.setId}`)
    await expect(memberPicker(page)).toBeVisible()
    await expect(forgetButton(page)).toHaveCount(0)
  })

  test('choosing a remembered set whose record is gone shows the not-found message, keeps the build, and removes it from storage and the select', async ({ page }) => {
    await seedStorage(page, OPENED_SETS_STORAGE_KEY, [openedEntry(MISSING_ID, 'Gone set')])
    await openPage(page)
    await expect(buildSets(page)).toHaveText(['Gone set (shared)'])
    await waitForRun(page, () => page.getByTestId('build-order-text').fill(EDITED_COPY_TEXT))
    page.once('dialog', (dialog) => void dialog.accept())
    await select(page).selectOption(`set:${MISSING_ID}`)

    await expect(loadError(page)).toHaveText('That build set was not found. The current build is unchanged.')
    await expect(page.getByTestId('build-order-text')).toHaveValue(EDITED_COPY_TEXT)
    await expect(buildSets(page)).toHaveCount(0)
    expect(await storedOpenedIds(page)).toEqual([])
  })

  test('a link to a remembered set that is gone shows the not-found message and removes it from storage', async ({ page }) => {
    await seedStorage(page, OPENED_SETS_STORAGE_KEY, [openedEntry(MISSING_ID, 'Gone set')])
    await page.goto(`${AOE4_PAGE}?s=${MISSING_ID}`)
    await expect(loadError(page)).toHaveText('That build set was not found. Showing the default build.')
    await expect(status(page)).toHaveAttribute('data-status', 'current')
    expect(await storedOpenedIds(page)).toEqual([])
    await expect(buildSets(page)).toHaveCount(0)
  })

  test('another tab of the same browser sees a Forget and a newly opened set in its select without a reload', async ({ page, request, context }) => {
    const first = await createSetFixture(request, MEMBERS)
    const second = await createSetFixture(request, [saveBody('Solo build')])
    await openBuildSetLink(page, first.setId)
    await expect.poll(() => storedOpenedIds(page)).toEqual([first.setId])
    await openPage(page)
    await expect(buildSets(page)).toHaveText([SHARED_LABEL])

    const other = await context.newPage()
    await openBuildSetLink(other, first.setId)
    await forgetButton(other).click()
    await expect(buildSets(page)).toHaveCount(0)

    await openBuildSetLink(other, second.setId)
    await expect(buildSets(page)).toHaveText([SHARED_LABEL])
    await other.close()
  })

  test('a set forgotten in another tab stays listed in the tab that has it open, without Forget', async ({ page, request, context }) => {
    const fixture = await createSetFixture(request, MEMBERS)
    await openBuildSetLink(page, fixture.setId)
    await expect(forgetButton(page)).toBeVisible()

    const other = await context.newPage()
    await openBuildSetLink(other, fixture.setId)
    await forgetButton(other).click()
    await expect(forgetButton(page)).toHaveCount(0)
    await expect(buildSets(page)).toHaveText([SHARED_LABEL])
    await other.close()
  })

  test('a link still opens the set when localStorage throws, with no Forget and no page error', async ({ page, request }) => {
    const fixture = await createSetFixture(request, MEMBERS)
    const errors: string[] = []
    page.on('pageerror', (error) => errors.push(error.message))
    await page.addInitScript(() => {
      Object.defineProperty(window, 'localStorage', {
        get() {
          throw new DOMException('denied', 'SecurityError')
        },
      })
    })
    await page.goto(`${AOE4_PAGE}?s=${fixture.setId}`)
    await expect(memberPicker(page)).toBeVisible()
    await expect(status(page)).toHaveAttribute('data-status', 'current')
    await expect(forgetButton(page)).toHaveCount(0)
    expect(errors).toEqual([])
  })
})
