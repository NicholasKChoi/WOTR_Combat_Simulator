import { expect, type Page } from '@playwright/test'
import {
  MIN_SUPPORTED_VIEWPORT,
  SPLIT_VIEWPORT,
  WARM_UP_TIMEOUT_MS,
  WIDE_VIEWPORT,
  createSetFixture,
  gatedTest,
  openBuildSetLink,
  openPage,
  setMemberBody,
  simulateOk,
  uniqueClient,
  type SetFixture,
} from './helpers'

const test = gatedTest('aoe4-compare-table-fit')
test.describe.configure({ timeout: 120_000 })

const SCROLL = 'compare-scroll'
const TABLE = 'compare-key-numbers'
const MEMBERS = [setMemberBody('Fit first', 300, 2), setMemberBody('Fit second', 420, 5), setMemberBody('Fit third', 600, 8)]

let threeMembers: SetFixture

test.beforeAll(async ({ request }) => {
  threeMembers = await createSetFixture(request, MEMBERS, uniqueClient('aoe4-compare-table-fit-fixture'))
  await simulateOk(request, MEMBERS[0].buildOrder, MEMBERS[0].durationSeconds, WARM_UP_TIMEOUT_MS)
})

const VIEWPORTS = [
  ['1200', MIN_SUPPORTED_VIEWPORT],
  ['1280', SPLIT_VIEWPORT],
  ['1800', WIDE_VIEWPORT],
] as const

const CASES = [
  ['the default page (one run)', 2, (page: Page) => openPage(page)],
  ['a set of three members', 4, (page: Page) => openBuildSetLink(page, threeMembers.setId)],
] as const

for (const [width, viewport] of VIEWPORTS) {
  for (const [label, columns, open] of CASES) {
    test(`at ${width} px wide the key results table fits its wrapper and the page, with every cell readable, on ${label}`, async ({ page }) => {
      await page.setViewportSize(viewport)
      await open(page)
      await expect(page.getByTestId(SCROLL).getByTestId(TABLE)).toBeVisible()
      await expect(page.getByTestId(SCROLL)).toHaveCSS('overflow-x', 'auto')
      await expect(page.getByTestId(TABLE).locator('th')).toHaveCount(columns)
      await expect
        .poll(() =>
          page.evaluate(
            ({ scroll, table }) => {
              const box = document.querySelector(`[data-testid="${scroll}"]`) as HTMLElement
              const cells = [...document.querySelectorAll(`[data-testid="${table}"] th, [data-testid="${table}"] td`)] as HTMLElement[]
              return {
                wrapperOverflow: Math.max(0, box.scrollWidth - box.clientWidth),
                pageOverflow: Math.max(0, document.documentElement.scrollWidth - window.innerWidth),
                clippedCells: cells.filter((cell) => cell.scrollWidth > cell.clientWidth).length,
              }
            },
            { scroll: SCROLL, table: TABLE },
          ),
        )
        .toEqual({ wrapperOverflow: 0, pageOverflow: 0, clippedCells: 0 })
    })
  }
}
