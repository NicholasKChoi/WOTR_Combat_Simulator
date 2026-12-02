import { expect, type APIRequestContext, type Page, type Request } from '@playwright/test'
import { listBuilds } from '../lib/aoe4-build-order/builds'
import { formatBuildOrderText } from '../lib/aoe4-build-order/parse-text'
import { AUTO_RUN_DEBOUNCE_MS } from '../components/apps/aoe4-build-order/auto-run'
import { MY_BUILDS_STORAGE_KEY } from '../components/apps/aoe4-build-order/my-builds-storage'
import { MY_SETS_STORAGE_KEY } from '../components/apps/aoe4-build-order/my-sets-storage'
import {
  AOE4_PAGE,
  BUILD_SETS_PATH,
  EDITED_COPY_TEXT,
  FIXTURE_SET_NAME,
  MIN_SUPPORTED_VIEWPORT,
  NAMED_BUILDS_PATH,
  WIDE_VIEWPORT,
  bodyDuration,
  buildSetUrl,
  createNamedFixture,
  createSetAs,
  createSetFixture,
  gatedTest,
  holdRequests,
  isNamedPost,
  isSimulatePost,
  namedBuildUrl,
  openPage,
  setMemberBody,
  saveCopy,
  submitCopy,
  waitForRun,
} from './helpers'
import { SAVED_NAME_MAX_CHARS } from '../lib/aoe4-build-order/saved-builds'

const test = gatedTest('aoe4-build-sets')
test.describe.configure({ timeout: 120_000 })

const DEFAULT = listBuilds()[0]
const MISSING_ID = 'MMMMMMMMMMMMMMMMMMMMMM'
const OTHER_MISSING_ID = 'NNNNNNNNNNNNNNNNNNNNNN'

const MEMBERS = [setMemberBody('Alpha build', 300, 2), setMemberBody('Bravo build', 360, 3), setMemberBody('Charlie build', 420, 4)]
const DURATIONS = MEMBERS.map((member) => member.durationSeconds)

const status = (page: Page) => page.getByTestId('auto-run-status')
const textarea = (page: Page) => page.getByTestId('build-order-text')
const duration = (page: Page) => page.getByTestId('duration-seconds')
const select = (page: Page) => page.getByTestId('build-order-select')
const checkedOption = (page: Page) => select(page).locator('option:checked')
const groupOptions = (page: Page, group: string) => select(page).locator(`optgroup[label="${group}"] option`)
const picker = (page: Page) => page.getByTestId('set-member-picker')
const member = (page: Page, position: number) => page.locator(`[data-testid="set-member"][data-position="${position}"]`)
const loadError = (page: Page) => page.getByTestId('saved-build-error')
const populationLines = (page: Page, key: string) => page.getByTestId('chart-population').locator(`path[data-series="${key}"]`)

const isSetGet = (r: Request) => new URL(r.url()).pathname.startsWith(`${BUILD_SETS_PATH}/`) && r.method() === 'GET'
const isNamedGet = (r: Request) => new URL(r.url()).pathname.startsWith(`${NAMED_BUILDS_PATH}/`) && r.method() === 'GET'

function seen(page: Page, event: 'request' | 'requestfailed', matches: (r: Request) => boolean): Request[] {
  const found: Request[] = []
  page.on(event as 'request', (r: Request) => {
    if (matches(r)) found.push(r)
  })
  return found
}

function pageErrors(page: Page): string[] {
  const errors: string[] = []
  page.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text())
  })
  page.on('pageerror', (e) => errors.push(e.message))
  return errors
}

const simulateDurations = (posts: Request[]) => posts.map(bodyDuration).sort()

async function memberText(request: APIRequestContext, id: string): Promise<string> {
  const response = await request.get(namedBuildUrl(id))
  return formatBuildOrderText((await response.json()).buildOrder)
}

const stored = (id: string, name: string, editSecret: string) => ({ id, name, editSecret, revision: 1, updatedAt: '2026-12-01T00:00:00.000Z' })

const seedStorage = (page: Page, key: string, value: unknown) =>
  page.addInitScript(([storageKey, raw]) => window.localStorage.setItem(storageKey, raw), [key, JSON.stringify(value)])

const seedMySets = (page: Page, sets: unknown[]) => seedStorage(page, MY_SETS_STORAGE_KEY, { version: 1, sets })

async function openSetLink(page: Page, setId: string) {
  await page.goto(`${AOE4_PAGE}?s=${setId}`)
  await expect(status(page)).toHaveAttribute('data-status', 'current')
}

const expectSetUrl = (page: Page, setId: string) => expect.poll(() => new URL(page.url()).search).toBe(`?s=${setId}`)

// Answers the next dialog and records its message.
function answerDialog(page: Page, accept: boolean): string[] {
  const messages: string[] = []
  page.once('dialog', async (dialog) => {
    messages.push(dialog.message())
    await (accept ? dialog.accept() : dialog.dismiss())
  })
  return messages
}

test.describe('opening a set', () => {
  test('a ?s= link in a fresh context lists the set and its members as shared, shows the picker with member 1 active, and runs every member once', async ({ page, request, client }) => {
    const fixture = await createSetFixture(request, MEMBERS, client)
    const posts = seen(page, 'request', isSimulatePost)
    await openSetLink(page, fixture.setId)

    await expect(textarea(page)).toHaveValue(await memberText(request, fixture.memberIds[0]))
    await expect(duration(page)).toHaveValue('300')
    await expect(groupOptions(page, 'Build sets')).toHaveText([`${FIXTURE_SET_NAME} (shared)`])
    await expect(checkedOption(page)).toHaveText(`${FIXTURE_SET_NAME} (shared)`)
    await expect(groupOptions(page, 'Opened links')).toHaveText(MEMBERS.map((body) => `${body.buildOrder.name} (shared)`))
    await expect(page.getByTestId('set-member')).toHaveText(['1. Alpha build', '2. Bravo build', '3. Charlie build'])
    await expect(member(page, 1)).toHaveAttribute('aria-pressed', 'true')
    await expect(member(page, 2)).toHaveAttribute('aria-pressed', 'false')
    await expectSetUrl(page, fixture.setId)
    await page.waitForTimeout(AUTO_RUN_DEBOUNCE_MS + 500)
    expect(simulateDurations(posts)).toEqual(DURATIONS)
  })

  test('a set in My sets lists by its plain name, and choosing it with the build edited asks to discard first', async ({ page, request, client }) => {
    const fixture = await createSetFixture(request, MEMBERS.slice(0, 2), client)
    await seedMySets(page, [stored(fixture.setId, FIXTURE_SET_NAME, fixture.editSecret)])
    await openPage(page)
    await expect(groupOptions(page, 'Build sets')).toHaveText([FIXTURE_SET_NAME])
    await waitForRun(page, () => textarea(page).fill(EDITED_COPY_TEXT))

    const cancelled = answerDialog(page, false)
    await select(page).selectOption(`set:${fixture.setId}`)
    await expect.poll(() => cancelled).toEqual([`Discard your edits to "${DEFAULT.name}"?`])
    await page.waitForTimeout(1000)
    await expect(textarea(page)).toHaveValue(EDITED_COPY_TEXT)
    answerDialog(page, true)
    await select(page).selectOption(`set:${fixture.setId}`)
    await expect(member(page, 1)).toHaveAttribute('aria-pressed', 'true')
    await expect(textarea(page)).toHaveValue(await memberText(request, fixture.memberIds[0]))
    await expect(checkedOption(page)).toHaveText(FIXTURE_SET_NAME)
    await expectSetUrl(page, fixture.setId)
  })

  test('a member with no build record shows disabled as unavailable and draws nothing, while the others draw', async ({ page, request, client }) => {
    const first = await createNamedFixture(request, MEMBERS[0], client)
    const third = await createNamedFixture(request, MEMBERS[2], client)
    const set = await createSetAs(request, [first.id, MISSING_ID, third.id], client)
    await openSetLink(page, set.id)

    await expect(member(page, 2)).toBeDisabled()
    await expect(member(page, 2)).toHaveText('2. unavailable')
    await expect(populationLines(page, 'population')).toHaveCount(1)
    await expect(populationLines(page, 'm3:population')).toHaveCount(1)
    await expect(populationLines(page, 'm2:population')).toHaveCount(0)
  })

  for (const { label, members, message } of [
    { label: 'that 404s', members: null, message: 'That build set was not found. Showing the default build.' },
    { label: 'whose members all fail to load', members: [MISSING_ID, OTHER_MISSING_ID], message: 'That build set could not be loaded. Showing the default build.' },
  ]) {
    test(`a link to a set ${label} shows the set message and runs the default build`, async ({ page, request, client }) => {
      const setId = members === null ? MISSING_ID : (await createSetAs(request, members, client)).id
      await page.goto(`${AOE4_PAGE}?s=${setId}`)
      await expect(loadError(page)).toHaveText(message)
      await expect(status(page)).toHaveAttribute('data-status', 'current')
    })
  }

  test('choosing a set that is not found keeps the current build', async ({ page }) => {
    await seedMySets(page, [stored(MISSING_ID, 'Gone set', 'e'.repeat(43))])
    await openPage(page)
    await waitForRun(page, () => textarea(page).fill(EDITED_COPY_TEXT))
    answerDialog(page, true)
    await select(page).selectOption(`set:${MISSING_ID}`)
    await expect(loadError(page)).toHaveText('That build set was not found. The current build is unchanged.')
    await expect(textarea(page)).toHaveValue(EDITED_COPY_TEXT)
  })
})

test.describe('the open set', () => {
  test('a member switch asks to discard an edited member, then loads and runs the other member without re-running one that stays', async ({ page, request, client }) => {
    const fixture = await createSetFixture(request, MEMBERS, client)
    const posts = seen(page, 'request', isSimulatePost)
    await openSetLink(page, fixture.setId)
    await expect.poll(() => simulateDurations(posts)).toEqual(DURATIONS)
    await waitForRun(page, () => textarea(page).fill(EDITED_COPY_TEXT))

    const cancelled = answerDialog(page, false)
    await member(page, 2).click()
    await expect.poll(() => cancelled).toEqual(['Discard your edits to "Alpha build (shared)"?'])
    await expect(member(page, 1)).toHaveAttribute('aria-pressed', 'true')

    answerDialog(page, true)
    await member(page, 2).click()
    await expect(member(page, 2)).toHaveAttribute('aria-pressed', 'true')
    await expect(member(page, 1)).toHaveAttribute('aria-pressed', 'false')
    await expect(textarea(page)).toHaveValue(await memberText(request, fixture.memberIds[1]))
    await expect(duration(page)).toHaveValue('360')
    await expectSetUrl(page, fixture.setId)
    await page.waitForTimeout(AUTO_RUN_DEBOUNCE_MS + 500)
    expect(posts.filter((r) => bodyDuration(r) === 420)).toHaveLength(1)
  })

  test("choosing a template closes the set: no picker, the template's run drawn with bare keys, and s gone from the URL", async ({ page, request, client }) => {
    const fixture = await createSetFixture(request, MEMBERS.slice(0, 2), client)
    await openSetLink(page, fixture.setId)
    await expect(populationLines(page, 'm2:population')).toHaveCount(1)

    const template = listBuilds()[1].name
    await waitForRun(page, () => select(page).selectOption(`template:${template}`))
    await expect(picker(page)).toHaveCount(0)
    await expect(populationLines(page, 'population')).toHaveCount(1)
    await expect.poll(() => new URL(page.url()).searchParams.has('s')).toBe(false)
  })

  test('Save copy of a member that is not mine selects the copy and closes the set, and the set still opens with its members', async ({ page, request, client }) => {
    const fixture = await createSetFixture(request, MEMBERS.slice(0, 2), client)
    await openSetLink(page, fixture.setId)
    const { created } = await saveCopy(page, 'Copied member')

    await expect.poll(() => new URL(page.url()).search).toBe(`?n=${created.id}`)
    await expect(picker(page)).toHaveCount(0)

    await openSetLink(page, fixture.setId)
    await expect(page.getByTestId('set-member')).toHaveText(['1. Alpha build', '2. Bravo build'])
  })

  test('a Save copy whose reply lands after the editor text changed adds the copy and keeps the set open', async ({ page, request, client }) => {
    const fixture = await createSetFixture(request, MEMBERS.slice(0, 2), client)
    await openSetLink(page, fixture.setId)
    const release = await holdRequests(page, NAMED_BUILDS_PATH, 'POST')
    const posted = page.waitForRequest((r) => isNamedPost(r))
    await submitCopy(page, 'Held copy')
    await posted
    await waitForRun(page, () => textarea(page).fill(EDITED_COPY_TEXT))

    const responded = page.waitForResponse((r) => isNamedPost(r.request()))
    release()
    await responded
    await expect(checkedOption(page)).toHaveText(`${FIXTURE_SET_NAME} (shared) (edited)`)
    await expect(groupOptions(page, 'My builds')).toHaveText(['Held copy'])
    await expectSetUrl(page, fixture.setId)
  })

  test.describe('a member that is mine', () => {
    async function openWithMineMember(page: Page, request: APIRequestContext, client: string) {
      const mine = await createNamedFixture(request, MEMBERS[0], client)
      const other = await createNamedFixture(request, MEMBERS[1], client)
      const set = await createSetAs(request, [mine.id, other.id], client)
      await seedStorage(page, MY_BUILDS_STORAGE_KEY, { version: 1, builds: [stored(mine.id, 'Alpha build', mine.editSecret)] })
      await openSetLink(page, set.id)

      await expect(groupOptions(page, 'Opened links')).toHaveText(['Bravo build (shared)'])
      await waitForRun(page, () => textarea(page).fill(EDITED_COPY_TEXT))
      await expect(page.getByTestId('save-build')).toBeEnabled()
      return { mine, set }
    }

    const isPutOf = (id: string) => (r: Request) => r.method() === 'PUT' && new URL(r.url()).pathname === namedBuildUrl(id)

    test('Save a new version updates the build, keeps the set open and keeps ?s=', async ({ page, request, client }) => {
      const { mine, set } = await openWithMineMember(page, request, client)
      const responded = page.waitForResponse((r) => isPutOf(mine.id)(r.request()))
      await page.getByTestId('save-build').click()
      await responded

      await expect(checkedOption(page)).toHaveText(`${FIXTURE_SET_NAME} (shared)`)
      await page.waitForTimeout(500)
      await expectSetUrl(page, set.id)
    })

    test('a Save a new version reply that lands after a switch updates the member it saved and keeps ?s=', async ({ page, request, client }) => {
      const { mine, set } = await openWithMineMember(page, request, client)
      const release = await holdRequests(page, namedBuildUrl(mine.id), 'PUT')
      const sent = page.waitForRequest(isPutOf(mine.id))
      await page.getByTestId('save-build').click()
      await sent

      answerDialog(page, true)
      await member(page, 2).click()
      await expect(member(page, 2)).toHaveAttribute('aria-pressed', 'true')
      const responded = page.waitForResponse((r) => isPutOf(mine.id)(r.request()))
      release()
      await responded

      await member(page, 1).click()
      await expect(textarea(page)).toHaveValue(EDITED_COPY_TEXT)
      await expectSetUrl(page, set.id)
    })
  })

  test('a My sets write in another page re-reads the Build sets group and keeps the open set', async ({ page, context, request, client }) => {
    const fixture = await createSetFixture(request, MEMBERS.slice(0, 1), client)
    const second = await createSetAs(request, fixture.memberIds, client, 'Second set')
    await seedMySets(page, [stored(fixture.setId, FIXTURE_SET_NAME, fixture.editSecret)])
    await openSetLink(page, fixture.setId)
    await expect(groupOptions(page, 'Build sets')).toHaveText([FIXTURE_SET_NAME])

    const other = await context.newPage()
    await openPage(other)
    await other.evaluate(([key, value]) => window.localStorage.setItem(key, value), [MY_SETS_STORAGE_KEY, JSON.stringify({ version: 1, sets: [stored(second.id, 'Second set', second.editSecret)] })])
    await expect(groupOptions(page, 'Build sets')).toHaveText([FIXTURE_SET_NAME, 'Second set'])
  })

})

test.describe('member labels', () => {
  const longName = (head: string) => `${head} ${'long name '.repeat(20)}`.slice(0, SAVED_NAME_MAX_CHARS - 1) + 'x'
  const MEDIUM_NAME = 'Fast castle into knights'

  // Every value one evaluate reads, so a redraw between reads cannot mix two layouts.
  const readPicker = (page: Page) =>
    page.evaluate(() => {
      const bar = document.querySelector('[data-testid="run-bar"]')!
      const picker = document.querySelector('[data-testid="set-member-picker"]')!.getBoundingClientRect()
      const rootRem = parseFloat(getComputedStyle(document.documentElement).fontSize)
      const members = [...document.querySelectorAll<HTMLElement>('[data-testid="set-member"]')].map((button) => {
        const box = button.getBoundingClientRect()
        const name = button.querySelector<HTMLElement>('[data-testid="set-member-name"]')
        const prefix = button.querySelector<HTMLElement>('[data-testid="set-member-prefix"]')
        const nameBox = name?.getBoundingClientRect()
        const prefixBox = prefix?.getBoundingClientRect()
        return {
          title: button.title,
          ariaLabel: button.getAttribute('aria-label'),
          cut: name !== null && name.scrollWidth > name.clientWidth,
          ellipsis: name !== null && getComputedStyle(name).textOverflow === 'ellipsis',
          oneLine: nameBox !== undefined && nameBox.height < 2 * parseFloat(getComputedStyle(name!).lineHeight),
          withinThird: box.width <= picker.width / 3 + 0.5,
          // The prefix holds the swatch, so its own overflow covers a cut swatch too.
          prefixWhole: prefix !== null && prefix.scrollWidth <= prefix.clientWidth && prefixBox!.left >= box.left && prefixBox!.right <= (nameBox?.left ?? box.right) + 0.5,
          nameRems: (name?.clientWidth ?? 0) / rootRem,
        }
      })
      return {
        barShare: bar.scrollHeight / window.innerHeight <= 0.4,
        members,
      }
    })

  test('at 1200 px three 100-character names stay on one line, each cut with an ellipsis after a whole prefix, in a third of the picker, with the full label on hover', async ({ page, request, client }) => {
    const names = ['Alpha', 'Bravo', 'Charlie'].map(longName)
    const fixture = await createSetFixture(request, names.map((name, i) => setMemberBody(name, 300 + 60 * i, 2 + i)), client)
    await page.setViewportSize(MIN_SUPPORTED_VIEWPORT)
    await openSetLink(page, fixture.setId)
    await expect(page.getByTestId('set-member')).toHaveCount(3)

    await expect
      .poll(async () => {
        const { members, ...bar } = await readPicker(page)
        return { ...bar, members: members.map(({ nameRems, ...rest }) => rest) }
      })
      .toEqual({
        barShare: true,
        members: names.map((name, i) => {
          const label = `${i + 1}. ${name}`
          return { title: label, ariaLabel: label, cut: true, ellipsis: true, oneLine: true, withinThird: true, prefixWhole: true }
        }),
      })
  })

  test('a 2-character name is not cut at 1200 px, and at 1800 px a name wider than 8rem that fits its third shows in full', async ({ page, request, client }) => {
    const names = ['Ab', MEDIUM_NAME, longName('Charlie')]
    const fixture = await createSetFixture(request, names.map((name, i) => setMemberBody(name, 300 + 60 * i, 2 + i)), client)
    await page.setViewportSize(MIN_SUPPORTED_VIEWPORT)
    await openSetLink(page, fixture.setId)
    await expect(page.getByTestId('set-member')).toHaveCount(3)
    await expect.poll(async () => (await readPicker(page)).members[0].cut).toBe(false)

    await page.setViewportSize(WIDE_VIEWPORT)
    await expect
      .poll(async () => {
        const medium = (await readPicker(page)).members[1]
        return { cut: medium.cut, widerThan8rem: medium.nameRems > 8 }
      })
      .toEqual({ cut: false, widerThan8rem: true })
  })

  test('at 1200 px a set of short names around an unavailable member cuts no name and keeps the run bar within its share', async ({ page, request, client }) => {
    const first = await createNamedFixture(request, setMemberBody('Fast castle', 300, 2), client)
    const third = await createNamedFixture(request, setMemberBody('Feudal rush', 420, 4), client)
    const set = await createSetAs(request, [first.id, MISSING_ID, third.id], client)
    await page.setViewportSize(MIN_SUPPORTED_VIEWPORT)
    await openSetLink(page, set.id)
    await expect(page.getByTestId('set-member')).toHaveCount(3)

    await expect
      .poll(async () => {
        const { barShare, members } = await readPicker(page)
        return { barShare, cut: members.map((m) => m.cut) }
      })
      .toEqual({ barShare: true, cut: [false, false, false] })
  })
})

test.describe('leaving while a set loads', () => {
  test('while the set reply is held the select is disabled; leaving aborts it and requests no member, with no console error', async ({ page, request, client, gate }) => {
    const fixture = await createSetFixture(request, MEMBERS.slice(0, 2), client)
    const errors = pageErrors(page)
    await page.route(`**${buildSetUrl(fixture.setId)}`, async (route) => {
      await gate.opened
      await route.fallback().catch(() => {})
    })
    const setGets = seen(page, 'request', isSetGet)
    const failed = seen(page, 'requestfailed', isSetGet)
    const memberGets = seen(page, 'request', isNamedGet)
    await page.goto(`${AOE4_PAGE}?s=${fixture.setId}`)
    await expect.poll(() => setGets.length).toBe(1)
    await expect(select(page)).toBeDisabled()

    await page.locator('a[href="/"]').first().click()
    await page.waitForURL(/\/$/)
    gate.open()
    await page.waitForTimeout(1000)
    expect(memberGets).toEqual([])
    expect(failed.map((r) => r.url())).toEqual([expect.stringContaining(buildSetUrl(fixture.setId))])
    expect(errors).toEqual([])
  })

  test('leaving while the member replies are held aborts each member request, with no console error', async ({ page, request, client, gate }) => {
    const fixture = await createSetFixture(request, MEMBERS.slice(0, 2), client)
    const errors = pageErrors(page)
    await page.route((url) => url.pathname.startsWith(`${NAMED_BUILDS_PATH}/`), async (route) => {
      await gate.opened
      await route.fallback().catch(() => {})
    })
    const memberGets = seen(page, 'request', isNamedGet)
    const failed = seen(page, 'requestfailed', isNamedGet)
    await page.goto(`${AOE4_PAGE}?s=${fixture.setId}`)
    await expect.poll(() => memberGets.length).toBe(2)

    await page.locator('a[href="/"]').first().click()
    await page.waitForURL(/\/$/)
    await expect.poll(() => failed.map((r) => new URL(r.url()).pathname).sort()).toEqual(fixture.memberIds.map(namedBuildUrl).sort())
    await page.waitForTimeout(500)
    expect(errors).toEqual([])
  })
})
