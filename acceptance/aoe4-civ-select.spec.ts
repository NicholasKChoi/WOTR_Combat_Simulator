import { expect, type Page } from '@playwright/test'
import { formatBuildOrderText } from '../lib/aoe4-build-order/parse-text'
import type { BuildOrder } from '../lib/aoe4-build-order/model'
import { createNamedFixture, createSetAs, gatedTest, isSimulatePost, openBuildSetLink, openPage, saveBody, switchToMember } from './helpers'

const test = gatedTest('aoe4-civ-select')
test.describe.configure({ timeout: 120_000 })

const ABBASID_ORDER: BuildOrder = {
  civ: 'abbasid',
  name: 'Abbasid wood opening',
  start: { rally: 'wood' },
  steps: [
    { action: 'produce', producer: 'capital-town-center', unit: 'villager', count: 4 },
    { action: 'build', building: 'house-of-wisdom', from: 'sheep', then: 'sheep' },
  ],
}
const ABBASID_TEXT = formatBuildOrderText(ABBASID_ORDER)
// The same steps with no civ line: the Abbasid-only building is an unknown id on English data.
const BODY_TEXT = ABBASID_TEXT.split('\n').slice(1).join('\n')

const civSelect = (page: Page) => page.getByTestId('civ-select')
const textarea = (page: Page) => page.getByTestId('build-order-text')
const status = (page: Page) => page.getByTestId('auto-run-status')

async function fillText(page: Page, text: string) {
  await textarea(page).fill(text)
  await expect(textarea(page)).toHaveValue(text)
}

test.describe('the Civ select in the run bar', () => {
  test('it is labelled Civ, lists English and Abbasid, and sits between the Build select and the duration field', async ({ page }) => {
    await openPage(page)
    await expect(page.getByLabel('Civ', { exact: true })).toHaveAttribute('data-testid', 'civ-select')
    await expect(civSelect(page).locator('option')).toHaveText(['English', 'Abbasid Dynasty'])
    await expect(civSelect(page)).toHaveValue('english')
    const order = await page.evaluate(() => {
      const ids = ['build-order-select', 'civ-select', 'duration-seconds']
      const nodes = ids.map((id) => document.querySelector(`[data-testid="${id}"]`)!)
      return nodes.map((node, i) => (i === 0 ? true : Boolean(nodes[i - 1].compareDocumentPosition(node) & Node.DOCUMENT_POSITION_FOLLOWING)))
    })
    expect(order).toEqual([true, true, true])
  })

  test('choosing Abbasid writes the civ line first, keeps the steps, and the text then runs on Abbasid data; choosing English removes the line again', async ({ page }) => {
    await openPage(page)
    await fillText(page, BODY_TEXT)
    await expect(status(page)).toHaveAttribute('data-status', 'invalid')

    const posted = page.waitForRequest(isSimulatePost)
    await civSelect(page).selectOption('abbasid')
    await expect(textarea(page)).toHaveValue(ABBASID_TEXT)
    expect((await posted).postDataJSON().buildOrder.civ).toBe('abbasid')
    await expect(status(page)).toHaveAttribute('data-status', 'current')
    await expect(civSelect(page)).toHaveValue('abbasid')

    await civSelect(page).selectOption('english')
    await expect(textarea(page)).toHaveValue(BODY_TEXT)
    await expect(status(page)).toHaveAttribute('data-status', 'invalid')
  })

  test('a civ line the parser rejects shows English in the select and is replaced by the choice', async ({ page }) => {
    await openPage(page)
    await fillText(page, `civ: french\n${BODY_TEXT}`)
    await expect(civSelect(page)).toHaveValue('english')
    await civSelect(page).selectOption('abbasid')
    await expect(textarea(page)).toHaveValue(ABBASID_TEXT)
  })

})

test.describe('the Civ select with sets', () => {
  test('a set may mix civs: it is disabled while the set is open, shows each member its own civ, and each member runs on its own civ data', async ({ page, request, client }) => {
    const english = await createNamedFixture(request, saveBody('English member'), client)
    const abbasid = await createNamedFixture(request, { durationSeconds: 180, buildOrder: ABBASID_ORDER }, client)
    const set = await createSetAs(request, [english.id, abbasid.id], client)
    await openBuildSetLink(page, set.id)

    await expect(civSelect(page)).toBeDisabled()
    await expect(page.getByTestId('build-order-select')).toBeEnabled()
    await expect(civSelect(page)).toHaveValue('english')
    await expect(status(page)).toHaveAttribute('data-status', 'current')

    await switchToMember(page, 2)
    await expect(civSelect(page)).toHaveValue('abbasid')
    await expect(textarea(page)).toHaveValue(ABBASID_TEXT)
    await expect(status(page)).toHaveAttribute('data-status', 'current')
    await expect(civSelect(page)).toBeDisabled()
  })
})
