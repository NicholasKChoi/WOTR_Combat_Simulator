import { expect } from '@playwright/test'
import {
  activeMemberPosition,
  createSetFixture,
  gatedTest,
  memberLabels,
  memberPicker,
  openBuildSetLink,
  setMemberBody,
} from './helpers'

const test = gatedTest('aoe4-set-member-dropdown')
test.describe.configure({ timeout: 120_000 })

const NAMES = ['Alpha build', 'Bravo build', 'Charlie build']
const MEMBERS = NAMES.map((name, i) => setMemberBody(name, 300 + 60 * i, 2 + i))

test.describe('the set member dropdown', () => {
  test('is labelled Set member and Tab from the Build select reaches it next', async ({ page, request, client }) => {
    const fixture = await createSetFixture(request, MEMBERS, client)
    await openBuildSetLink(page, fixture.setId)

    await expect(page.getByLabel('Set member')).toHaveAttribute('data-testid', 'set-member-picker')
    await page.getByTestId('build-order-select').focus()
    await page.keyboard.press('Tab')
    await expect(memberPicker(page)).toBeFocused()
  })

  test('lists every member by its full label, and the keyboard moves the selection to the next member and the title', async ({ page, request, client }) => {
    const fixture = await createSetFixture(request, MEMBERS, client)
    await openBuildSetLink(page, fixture.setId)

    await expect(memberPicker(page).locator('option')).toHaveText(memberLabels(NAMES))

    await memberPicker(page).focus()
    await page.keyboard.press('ArrowDown')
    await expect.poll(() => activeMemberPosition(page)).toBe(2)
    await expect(memberPicker(page)).toHaveAttribute('title', memberLabels(NAMES)[1])
  })
})
