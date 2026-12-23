import { expect, type Page } from '@playwright/test'
import { OPENED_SETS_STORAGE_KEY } from '../components/apps/aoe4-build-order/opened-sets-storage'
import { createSetFixture, gatedTest, openBuildSetLink, openPage, saveBody, setMemberBody } from './helpers'

const test = gatedTest('aoe4-opened-sets-order')
test.describe.configure({ timeout: 120_000 })

const select = (page: Page) => page.getByTestId('build-order-select')
const buildSetLabels = (page: Page) => select(page).locator('optgroup[label="Build sets"] option')

const storedOpenedIds = (page: Page): Promise<string[]> =>
  page.evaluate((key) => {
    const raw = window.localStorage.getItem(key)
    return raw === null ? [] : JSON.parse(raw).sets.map((entry: { id: string }) => entry.id)
  }, OPENED_SETS_STORAGE_KEY)

test.describe('opened sets order', () => {
  test('opening a remembered set again moves it to the front of the stored list, and the next load lists it first', async ({ page, request }) => {
    const first = await createSetFixture(request, [setMemberBody('Alpha build', 300, 2), setMemberBody('Bravo build', 360, 3)])
    const second = await createSetFixture(request, [saveBody('Solo build')])

    await openBuildSetLink(page, first.setId)
    await expect.poll(() => storedOpenedIds(page)).toEqual([first.setId])
    await openBuildSetLink(page, second.setId)
    await expect.poll(() => storedOpenedIds(page)).toEqual([second.setId, first.setId])

    await openPage(page)
    await expect(buildSetLabels(page)).toHaveCount(2)
    await select(page).selectOption(`set:${first.setId}`)
    await expect.poll(() => storedOpenedIds(page)).toEqual([first.setId, second.setId])

    await openPage(page)
    await expect(buildSetLabels(page)).toHaveCount(2)
    await expect(buildSetLabels(page).first()).toHaveAttribute('value', `set:${first.setId}`)
  })
})
