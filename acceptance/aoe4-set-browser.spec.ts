import { expect, type APIRequestContext, type Page, type Request, type Route } from '@playwright/test'
import { MY_SETS_STORAGE_KEY } from '../components/apps/aoe4-build-order/my-sets-storage'
import {
  BUILD_SETS_PATH,
  EDITED_COPY_TEXT,
  MIN_SUPPORTED_VIEWPORT,
  SPLIT_VIEWPORT,
  WIDE_VIEWPORT,
  buildSetUrl,
  createNamedFixture,
  createSetAs,
  createSetFixture,
  gatedTest,
  holdRequests,
  memberPicker,
  openBuildSetLink,
  openPage,
  reply,
  saveBody,
  setMemberBody,
  waitForRun,
} from './helpers'

const test = gatedTest('aoe4-set-browser')
test.describe.configure({ timeout: 120_000 })

const DEBOUNCE_MS = 300
const MISSING_ID = 'MMMMMMMMMMMMMMMMMMMMMM'
const OWN_ID = 'OOOOOOOOOOOOOOOOOOOOOO'

const browseButton = (page: Page) => page.getByTestId('browse-sets')
const dialog = (page: Page) => page.getByTestId('set-browser')
const nameField = (page: Page) => page.getByTestId('set-browser-name')
const civField = (page: Page) => page.getByTestId('set-browser-civ')
const rows = (page: Page) => page.getByTestId('set-browser-row')
const results = (page: Page) => page.getByTestId('set-browser-results')
const select = (page: Page) => page.getByTestId('build-order-select')
const checkedOption = (page: Page) => select(page).locator('option:checked')
const buildSets = (page: Page) => select(page).locator('optgroup[label="Build sets"] option')

const isList = (request: Request) => request.method() === 'GET' && new URL(request.url()).pathname === BUILD_SETS_PATH
const listParams = (request: Request) => Object.fromEntries(new URL(request.url()).searchParams)

const abbasidBody = (name: string) => ({
  buildOrder: { civ: 'abbasid', name, start: { rally: 'wood' }, steps: [{ action: 'produce', producer: 'capital-town-center', unit: 'villager', count: 4 }] },
  durationSeconds: 300,
})

// The list requests the page sends from now on, in order.
function recordLists(page: Page): Request[] {
  const seen: Request[] = []
  page.on('request', (request) => {
    if (isList(request)) seen.push(request)
  })
  return seen
}

// A set of one Abbasid member, created by this test's client (the browser context owns nothing).
async function abbasidSet(request: APIRequestContext, client: string, setName: string, memberName: string) {
  const member = await createNamedFixture(request, abbasidBody(memberName), client)
  const set = await createSetAs(request, [member.id], client, setName)
  return { id: set.id, memberId: member.id, editSecret: set.editSecret }
}

const summary = (id: string, name: string, over: Record<string, unknown> = {}) => ({
  id,
  name,
  members: [{ id: `${id}-m`, name: `${name} member`, civ: 'english' }],
  civs: ['english'],
  updatedAt: '2026-12-01T00:00:00.000Z',
  ...over,
})

const id22 = (letter: string) => letter.repeat(22)

const stubList = (page: Page, respond: (route: Route, params: Record<string, string>) => Promise<void>) =>
  page.route((url) => url.pathname === BUILD_SETS_PATH, (route) => (isList(route.request()) ? respond(route, listParams(route.request())) : route.fallback()))

const seedMySets = (page: Page, sets: { id: string; name: string; editSecret: string }[]) =>
  page.addInitScript(
    ([key, raw]) => window.localStorage.setItem(key, raw),
    [MY_SETS_STORAGE_KEY, JSON.stringify({ version: 1, sets: sets.map((set) => ({ ...set, revision: 1, updatedAt: '2026-12-01T00:00:00.000Z' })) })],
  )

async function openBrowser(page: Page) {
  await browseButton(page).click()
  await expect(dialog(page)).toBeVisible()
}

const unique = (client: string) => client.slice(-12)

test.describe('finding a set', () => {
  test('Browse sets opens with focus in the name field, and the name and civ filters narrow the list to the set', async ({ page, request, client }) => {
    const name = `Findable ${unique(client)}`
    await abbasidSet(request, client, name, `Abbasid opener ${unique(client)}`)
    await openPage(page)
    await expect(dialog(page)).toBeHidden()
    const lists = recordLists(page)
    await openBrowser(page)
    await expect(nameField(page)).toBeFocused()
    await expect.poll(() => lists.length).toBe(1)
    expect(listParams(lists[0])).toEqual({})

    await nameField(page).pressSequentially(name, { delay: 15 })
    await expect.poll(() => lists.filter((request) => 'q' in listParams(request)).map((request) => listParams(request).q)).toEqual([name])
    await expect(rows(page)).toHaveCount(1)
    await expect(rows(page).first()).toContainText(name)
    await expect(rows(page).first()).toContainText(`Abbasid opener ${unique(client)}`)
    await expect(rows(page).first()).toContainText('Abbasid Dynasty')
    await expect(rows(page).first().getByTestId('set-browser-open')).toBeVisible()

    await civField(page).selectOption('english')
    await expect(results(page)).toHaveAttribute('aria-busy', 'false')
    await expect(rows(page)).toHaveCount(0)
    await civField(page).selectOption('abbasid')
    await expect(results(page)).toHaveAttribute('aria-busy', 'false')
    await expect(rows(page)).toHaveCount(1)
    expect(listParams(lists.at(-1)!)).toEqual({ q: name, civ: 'abbasid' })

    await nameField(page).fill(`zzz no such set ${unique(client)}`)
    await expect(page.getByTestId('set-browser-empty')).toHaveText('No sets match')
  })

  test('Open closes the dialog, selects the set, puts ?s=<id> in the URL, and the set is listed as shared after a reload', async ({ page, request, client }) => {
    const name = `Openable ${unique(client)}`
    const set = await abbasidSet(request, client, name, `Opener member ${unique(client)}`)
    await openPage(page)
    await openBrowser(page)
    await nameField(page).fill(name)
    await expect(results(page)).toHaveAttribute('aria-busy', 'false')
    await rows(page).first().getByTestId('set-browser-open').click()

    await expect(dialog(page)).toBeHidden()
    await expect(memberPicker(page)).toBeVisible()
    await expect(checkedOption(page)).toHaveText(`${name} (shared)`)
    await expect.poll(() => new URL(page.url()).search).toBe(`?s=${set.id}`)

    await openPage(page)
    await expect(buildSets(page)).toHaveText([`${name} (shared)`])
    await select(page).selectOption(`set:${set.id}`)
    await expect(memberPicker(page)).toBeVisible()
  })

  test('a set this browser owns is left out of the rows while another client set with a matching name stays', async ({ page, request, client }) => {
    const prefix = `Pair ${unique(client)}`
    const mine = await createSetFixture(request, [saveBody(`Mine member ${unique(client)}`)], client)
    await createSetAs(request, mine.memberIds, client, `${prefix} theirs`)
    const own = await createSetAs(request, mine.memberIds, client, `${prefix} mine`)
    await seedMySets(page, [{ id: own.id, name: `${prefix} mine`, editSecret: own.editSecret }])
    await openPage(page)
    await openBrowser(page)
    await nameField(page).fill(prefix)
    await expect(rows(page)).toHaveCount(1)
    await expect(rows(page).first()).toContainText(`${prefix} theirs`)
  })
})

test.describe('paging', () => {
  test('a page of only My sets keeps More, More appends the next pages without removing the first, and a changed name starts again', async ({ page }) => {
    await seedMySets(page, [{ id: OWN_ID, name: 'Own set', editSecret: 'e'.repeat(43) }])
    const requested: Record<string, string>[] = []
    await stubList(page, async (route, params) => {
      requested.push(params)
      const bodies: Record<string, unknown> = {
        none: { sets: [summary(OWN_ID, 'Own set')], nextCursor: '20', truncated: false },
        '20': { sets: [summary(id22('A'), 'Alpha set')], nextCursor: '40', truncated: false },
        '40': { sets: [summary(id22('B'), 'Bravo set')], nextCursor: null, truncated: false },
      }
      await reply(200, bodies[params.cursor ?? 'none'])(route)
    })
    await openPage(page)
    await openBrowser(page)
    await expect(results(page)).toHaveAttribute('aria-busy', 'false')
    await expect(rows(page)).toHaveCount(0)
    await expect(page.getByTestId('set-browser-more')).toBeVisible()
    await expect(page.getByTestId('set-browser-empty')).toHaveCount(0)

    await page.getByTestId('set-browser-more').click()
    await expect(rows(page)).toHaveCount(1)
    await page.getByTestId('set-browser-more').click()
    await expect(rows(page)).toHaveText([/Alpha set/, /Bravo set/])
    await expect(page.getByTestId('set-browser-more')).toHaveCount(0)
    expect(requested).toEqual([{}, { cursor: '20' }, { cursor: '40' }])

    await nameField(page).fill('Set')
    await expect.poll(() => requested.at(-1)).toEqual({ q: 'Set' })
  })

  test('the rows of the old filter are not shown while the new filter loads', async ({ page }) => {
    let release = () => {}
    const gate = new Promise<void>((resolve) => (release = resolve))
    await stubList(page, async (route, params) => {
      if (params.q === undefined) return reply(200, { sets: [summary(id22('A'), 'Alpha set'), summary(id22('B'), 'Bravo set')], nextCursor: null, truncated: false })(route)
      await gate
      await reply(200, { sets: [summary(id22('C'), 'Charlie set')], nextCursor: null, truncated: false })(route).catch(() => {})
    })
    await openPage(page)
    await openBrowser(page)
    await expect(rows(page)).toHaveCount(2)

    await nameField(page).fill('Charlie')
    await expect(results(page)).toHaveAttribute('aria-busy', 'true')
    await expect(rows(page)).toHaveCount(0)
    release()
    await expect(rows(page)).toHaveText([/Charlie set/])
  })

  test('the last page holding only My sets shows No sets match, not More', async ({ page }) => {
    await seedMySets(page, [{ id: OWN_ID, name: 'Own set', editSecret: 'e'.repeat(43) }])
    await stubList(page, (route) => reply(200, { sets: [summary(OWN_ID, 'Own set')], nextCursor: null, truncated: false })(route))
    await openPage(page)
    await openBrowser(page)
    await expect(page.getByTestId('set-browser-empty')).toHaveText('No sets match')
    await expect(page.getByTestId('set-browser-more')).toHaveCount(0)
  })
})

test.describe('keyboard and focus', () => {
  test('Enter in the name field sends a list request at once, cancels the debounce, and is default-prevented so it cannot submit the run bar', async ({ page }) => {
    await openPage(page)
    await openBrowser(page)
    const lists = recordLists(page)
    await page.evaluate(() =>
      document.addEventListener('keydown', (event) => {
        if (event.key === 'Enter') (window as unknown as { enterPrevented: boolean }).enterPrevented = event.defaultPrevented
      }),
    )
    const started = Date.now()
    let sentAt = 0
    page.on('request', (request) => {
      if (isList(request) && listParams(request).q === 'abc') sentAt = Date.now()
    })
    await nameField(page).fill('abc')
    await nameField(page).press('Enter')
    await expect.poll(() => lists.length).toBe(1)
    expect(sentAt - started).toBeLessThan(DEBOUNCE_MS)
    await page.waitForTimeout(DEBOUNCE_MS + 200)
    expect(lists.map((request) => listParams(request).q)).toEqual(['abc'])
    expect(await page.evaluate(() => (window as unknown as { enterPrevented: boolean }).enterPrevented)).toBe(true)
    await expect(dialog(page)).toBeVisible()
  })

  test('Escape and Close close the dialog and return focus to Browse sets', async ({ page }) => {
    await openPage(page)
    for (const close of [() => page.keyboard.press('Escape'), () => page.getByTestId('set-browser-close').click()]) {
      await openBrowser(page)
      await close()
      await expect(dialog(page)).toBeHidden()
      await expect(browseButton(page)).toBeFocused()
    }
  })

  test('Tab and Shift+Tab wrap between the name field and Close', async ({ page, request, client }) => {
    await abbasidSet(request, client, `Tabbable ${unique(client)}`, `Tabbable member ${unique(client)}`)
    await openPage(page)
    await openBrowser(page)
    await expect(rows(page).first()).toBeVisible()
    await expect(nameField(page)).toBeFocused()
    await page.keyboard.press('Shift+Tab')
    await expect(page.getByTestId('set-browser-close')).toBeFocused()
    await page.keyboard.press('Tab')
    await expect(nameField(page)).toBeFocused()
  })

  test('Browse sets is disabled while a set load is in flight and enabled after', async ({ page, request, client }) => {
    const set = await createSetFixture(request, [saveBody(`Held member ${unique(client)}`)], client)
    const release = await holdRequests(page, buildSetUrl(set.setId), 'GET')
    await page.goto(`/apps/aoe4-build-order?s=${set.setId}`, { waitUntil: 'commit' })
    await expect(browseButton(page)).toBeDisabled()
    release()
    await expect(browseButton(page)).toBeEnabled()
  })
})

test.describe('states', () => {
  test('a held list request shows the busy state, and a later name change aborts it so its result never shows', async ({ page }) => {
    let release = () => {}
    const gate = new Promise<void>((resolve) => (release = resolve))
    let staleAnswered = () => {}
    const staleSettled = new Promise<void>((resolve) => (staleAnswered = resolve))
    await stubList(page, async (route, params) => {
      if (params.q === undefined) {
        await gate
        await reply(200, { sets: [summary(id22('S'), 'Stale set')], nextCursor: null, truncated: false })(route).catch(() => {})
        staleAnswered()
        return
      }
      await reply(200, { sets: [summary(id22('F'), 'Fresh set')], nextCursor: null, truncated: false })(route)
    })
    await openPage(page)
    await openBrowser(page)
    await expect(results(page)).toHaveAttribute('aria-busy', 'true')
    await expect(page.getByTestId('set-browser-loading')).toBeVisible()

    await page.evaluate(() =>
      new MutationObserver(() => {
        if (document.querySelector('[data-testid="set-browser-error"]')) (window as unknown as { errorSeen: boolean }).errorSeen = true
      }).observe(document.body, { childList: true, subtree: true }),
    )
    await nameField(page).fill('Fresh')
    await expect(rows(page)).toHaveText([/Fresh set/])
    await expect(results(page)).toHaveAttribute('aria-busy', 'false')
    release()
    await staleSettled
    await page.evaluate(() => new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve))))
    await expect(rows(page)).toHaveText([/Fresh set/])
    expect(await page.evaluate(() => (window as unknown as { errorSeen?: boolean }).errorSeen ?? false)).toBe(false)
  })

  test('a 429 shows the server message, a 503 shows an error whose Retry sends the request again, and truncated shows the 500-set note', async ({ page }) => {
    const replies: ((route: Route) => Promise<void>)[] = [
      reply(429, { error: 'too many set lists from this client; try again later' }, { 'Retry-After': '30' }),
      reply(503, { error: 'down' }),
      reply(200, { sets: [summary(id22('R'), 'Retried set')], nextCursor: null, truncated: true }),
    ]
    let calls = 0
    await stubList(page, (route) => replies[Math.min(calls++, replies.length - 1)](route))
    await openPage(page)
    await openBrowser(page)
    await expect(page.getByTestId('set-browser-error')).toContainText('too many set lists from this client; try again later')
    await expect(page.getByTestId('set-browser-retry')).toHaveCount(0)

    await nameField(page).press('Enter')
    await expect(page.getByTestId('set-browser-error')).toContainText('could not be loaded')
    await expect(page.getByTestId('set-browser-truncated')).toHaveCount(0)
    await page.getByTestId('set-browser-retry').click()
    await expect(rows(page)).toHaveText([/Retried set/])
    await expect(page.getByTestId('set-browser-error')).toHaveCount(0)
    await expect(page.getByTestId('set-browser-truncated')).toContainText('newest 500')
    expect(calls).toBe(3)
  })
})

test.describe('open outcomes', () => {
  test('declining the discard question leaves the dialog, the selected entry and the URL alone; accepting opens the set', async ({ page, request, client }) => {
    const name = `Discard ${unique(client)}`
    const set = await abbasidSet(request, client, name, `Discard member ${unique(client)}`)
    await openPage(page)
    await waitForRun(page, () => page.getByTestId('build-order-text').fill(EDITED_COPY_TEXT))
    const before = await checkedOption(page).textContent()
    await openBrowser(page)
    await nameField(page).fill(name)
    await expect(rows(page)).toHaveCount(1)

    page.once('dialog', (confirm) => void confirm.dismiss())
    await rows(page).first().getByTestId('set-browser-open').click()
    await expect(page.getByTestId('set-browser-open').first()).toBeEnabled()
    await expect(dialog(page)).toBeVisible()
    await page.waitForTimeout(500)
    await expect(checkedOption(page)).toHaveText(before ?? '')
    expect(new URL(page.url()).search).toBe('')
    await expect(page.getByTestId('build-order-text')).toHaveValue(EDITED_COPY_TEXT)

    page.once('dialog', (confirm) => void confirm.accept())
    await rows(page).first().getByTestId('set-browser-open').click()
    await expect(dialog(page)).toBeHidden()
    await expect(checkedOption(page)).toHaveText(`${name} (shared)`)
    await expect.poll(() => new URL(page.url()).search).toBe(`?s=${set.id}`)
  })

  test('Open disables the buttons while the set loads, and a set that is not found leaves the dialog open with a not-found message', async ({ page }) => {
    await stubList(page, (route) => reply(200, { sets: [summary(MISSING_ID, 'Vanished set'), summary(id22('K'), 'Other set')], nextCursor: '20', truncated: false })(route))
    await openPage(page)
    const before = await checkedOption(page).textContent()
    await openBrowser(page)
    await expect(rows(page)).toHaveCount(2)
    const release = await holdRequests(page, buildSetUrl(MISSING_ID), 'GET')
    await rows(page).first().getByTestId('set-browser-open').click()
    await expect(page.getByTestId('set-browser-open').nth(1)).toBeDisabled()
    await expect(page.getByTestId('set-browser-more')).toBeDisabled()
    release()

    await expect(page.getByTestId('set-browser-open-error')).toContainText('not found')
    await expect(dialog(page)).toBeVisible()
    await expect(page.getByTestId('set-browser-more')).toBeEnabled()
    await expect(checkedOption(page)).toHaveText(before ?? '')
    expect(new URL(page.url()).search).toBe('')
  })
})

test.describe('layout', () => {
  const longName = (head: string) => `${head} ${'long name '.repeat(10)}`.slice(0, 99) + 'x'
  const bigPage = {
    sets: Array.from({ length: 20 }, (_, i) =>
      summary(id22(String.fromCharCode(65 + i)), longName(`Set ${i}`), {
        members: [0, 1, 2].map((m) => ({ id: `${i}-${m}`, name: longName(`Member ${m}`), civ: 'english' })),
        civs: ['english', 'abbasid'],
      }),
    ),
    nextCursor: '20',
    truncated: true,
  }

  for (const viewport of [MIN_SUPPORTED_VIEWPORT, SPLIT_VIEWPORT, WIDE_VIEWPORT]) {
    test(`at ${viewport.width} px the open dialog stays inside the viewport with no row or filter clipped`, async ({ page }, testInfo) => {
      await page.setViewportSize(viewport)
      await stubList(page, (route) => reply(200, bigPage)(route))
      await openPage(page)
      await openBrowser(page)
      await expect(rows(page)).toHaveCount(20)
      const measure = () =>
        page.evaluate(() => {
          const box = document.querySelector('[data-testid="set-browser"]')!.getBoundingClientRect()
          const rowBoxes = [...document.querySelectorAll<HTMLElement>('[data-testid="set-browser-row"]')]
          const filters = [...document.querySelectorAll<HTMLElement>('[data-testid="set-browser-name"], [data-testid="set-browser-civ"]')]
          return {
            inside: box.left >= 0 && box.top >= 0 && box.right <= window.innerWidth && box.bottom <= window.innerHeight,
            rowsFit: rowBoxes.every((row) => row.scrollWidth <= row.clientWidth),
            filtersFit: filters.every((field) => field.scrollWidth <= field.clientWidth + 1 && field.getBoundingClientRect().right <= box.right),
          }
        })
      await expect.poll(measure).toEqual({ inside: true, rowsFit: true, filtersFit: true })
      await page.screenshot({ path: testInfo.outputPath(`browse-${viewport.width}.png`) })
    })
  }

  test('at 1200 px with an owned set open and the dialog closed, New set, Edit set and Browse sets share a line and the run bar holds its share', async ({ page, request, client }) => {
    const mine = await createSetFixture(request, [setMemberBody('Alpha', 300, 2), setMemberBody('Bravo', 360, 3), setMemberBody('Charlie', 420, 4)], client)
    await seedMySets(page, [{ id: mine.setId, name: 'Owned layout set', editSecret: mine.editSecret }])
    await page.setViewportSize(MIN_SUPPORTED_VIEWPORT)
    await openBuildSetLink(page, mine.setId)
    await expect(page.getByTestId('edit-set')).toBeVisible()
    const measure = () =>
      page.evaluate(() => {
        const bar = document.querySelector('[data-testid="run-bar"]')!
        const buttons = ['new-set', 'edit-set', 'browse-sets'].map((id) => document.querySelector(`[data-testid="${id}"]`)!.getBoundingClientRect())
        return {
          barShare: bar.getBoundingClientRect().height / window.innerHeight <= 0.4,
          contentShare: bar.scrollHeight / window.innerHeight <= 0.4,
          oneLine: buttons.every((button) => Math.abs(button.top - buttons[0].top) < 2),
        }
      })
    await expect.poll(measure).toEqual({ barShare: true, contentShare: true, oneLine: true })
  })
})
