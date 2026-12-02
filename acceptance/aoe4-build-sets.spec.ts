import { expect, type APIRequestContext, type Browser, type Page, type Request } from '@playwright/test'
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
  openBuildSetLink,
  openSavedBuild,
  NAMED_BUILDS_PATH,
  WIDE_VIEWPORT,
  blockStorageWrites,
  bodyDuration,
  buildSetUrl,
  copyButton,
  copyForm,
  postBuild,
  putBuildSet,
  reply,
  saveBody,
  uniqueClient,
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
import { revisionEtag } from '../lib/aoe4-build-order/named-builds'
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
    await openBuildSetLink(page, fixture.setId)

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
    await openBuildSetLink(page, set.id)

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
    await openBuildSetLink(page, fixture.setId)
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
    await openBuildSetLink(page, fixture.setId)
    await expect(populationLines(page, 'm2:population')).toHaveCount(1)

    const template = listBuilds()[1].name
    await waitForRun(page, () => select(page).selectOption(`template:${template}`))
    await expect(picker(page)).toHaveCount(0)
    await expect(populationLines(page, 'population')).toHaveCount(1)
    await expect.poll(() => new URL(page.url()).searchParams.has('s')).toBe(false)
  })

  test('Save copy of a member that is not mine selects the copy and closes the set, and the set still opens with its members', async ({ page, request, client }) => {
    const fixture = await createSetFixture(request, MEMBERS.slice(0, 2), client)
    await openBuildSetLink(page, fixture.setId)
    const { created } = await saveCopy(page, 'Copied member')

    await expect.poll(() => new URL(page.url()).search).toBe(`?n=${created.id}`)
    await expect(picker(page)).toHaveCount(0)

    await openBuildSetLink(page, fixture.setId)
    await expect(page.getByTestId('set-member')).toHaveText(['1. Alpha build', '2. Bravo build'])
  })

  test('a Save copy whose reply lands after the editor text changed adds the copy and keeps the set open', async ({ page, request, client }) => {
    const fixture = await createSetFixture(request, MEMBERS.slice(0, 2), client)
    await openBuildSetLink(page, fixture.setId)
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
      await openBuildSetLink(page, set.id)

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
    await openBuildSetLink(page, fixture.setId)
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
    await openBuildSetLink(page, fixture.setId)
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
    await openBuildSetLink(page, fixture.setId)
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
    await openBuildSetLink(page, set.id)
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

const newSetButton = (page: Page) => page.getByTestId('new-set')
const editSetButton = (page: Page) => page.getByTestId('edit-set')
const setFormBox = (page: Page) => page.getByTestId('set-form')
const setName = (page: Page) => page.getByTestId('set-name')
const setSlot = (page: Page, slot: number) => page.getByTestId(`set-member-${slot}`)
const setSave = (page: Page) => page.getByTestId('set-save')
const setError = (page: Page) => page.getByTestId('set-form-error')

const isSetPost = (r: Request) => new URL(r.url()).pathname === BUILD_SETS_PATH && r.method() === 'POST'
const isSetPut = (r: Request) => new URL(r.url()).pathname.startsWith(`${BUILD_SETS_PATH}/`) && r.method() === 'PUT'

const rawSets = (page: Page) => page.evaluate((key) => window.localStorage.getItem(key), MY_SETS_STORAGE_KEY)
const storedSets = async (page: Page) => JSON.parse((await rawSets(page)) ?? 'null')

const FORM_NAMES = MEMBERS.map((body) => body.buildOrder.name)
const SET_ERROR_412 = 'This set changed elsewhere'

async function savedBuilds(request: APIRequestContext, client: string) {
  const builds = []
  for (const body of MEMBERS) builds.push(await createNamedFixture(request, body, client))
  return builds
}

const seedMyBuilds = (page: Page, builds: { id: string; editSecret: string }[]) =>
  seedStorage(page, MY_BUILDS_STORAGE_KEY, { version: 1, builds: builds.map((build, i) => stored(build.id, FORM_NAMES[i], build.editSecret)) })

async function freshPage(browser: Browser, baseURL: string | undefined): Promise<{ page: Page; close: () => Promise<void> }> {
  const context = await browser.newContext({ baseURL, extraHTTPHeaders: { 'x-forwarded-for': uniqueClient('aoe4-build-sets-fresh') } })
  return { page: await context.newPage(), close: () => context.close() }
}

async function fillNewSet(page: Page, name: string, builds: { id: string }[]) {
  await newSetButton(page).click()
  await expect(setFormBox(page)).toBeVisible()
  await setName(page).fill(name)
  for (const [i, build] of builds.entries()) await setSlot(page, i + 1).selectOption(build.id)
}

async function createdSet(page: Page, action: () => Promise<unknown>): Promise<{ id: string; editSecret: string; revision: number; updatedAt: string }> {
  const responded = page.waitForResponse((r) => isSetPost(r.request()))
  await action()
  const response = await responded
  expect(response.status(), await response.text()).toBe(201)
  return response.json()
}

async function openMineSet(page: Page, request: APIRequestContext, client: string, count = 2) {
  const builds = await savedBuilds(request, client)
  const set = await createSetAs(request, builds.slice(0, count).map((build) => build.id), client)
  await seedMyBuilds(page, builds)
  await seedMySets(page, [stored(set.id, FIXTURE_SET_NAME, set.editSecret)])
  await openBuildSetLink(page, set.id)
  await expect(editSetButton(page)).toBeVisible()
  return { builds, set }
}

async function renameSet(page: Page, name: string): Promise<void> {
  await editSetButton(page).click()
  await setName(page).fill(name)
  await setSave(page).click()
}

test.describe('New set', () => {
  test('Save needs a name and slot 1, disables a pick in the other slots, creates the set, opens it, and a fresh context opens the same set', async ({ page, browser, baseURL, request, client }) => {
    const builds = await savedBuilds(request, client)
    await seedMyBuilds(page, builds)
    await openPage(page)
    await expect(newSetButton(page)).toBeVisible()
    await newSetButton(page).click()
    await expect(setName(page)).toBeFocused()
    await expect(setSave(page)).toBeDisabled()

    await setName(page).fill('Rush vs boom')
    await expect(setSave(page)).toBeDisabled()
    await setSlot(page, 1).selectOption(builds[0].id)
    await expect(setSave(page)).toBeEnabled()
    await setName(page).fill('   ')
    await expect(setSave(page)).toBeDisabled()
    await setName(page).fill('  Rush vs boom  ')
    await expect(setSave(page)).toBeEnabled()

    await expect(setSlot(page, 2).locator(`option[value="${builds[0].id}"]`)).toBeDisabled()
    await expect(setSlot(page, 2).locator(`option[value="${builds[1].id}"]`)).toBeEnabled()
    await expect(setSlot(page, 1).locator(`option[value="${builds[0].id}"]`)).toBeEnabled()
    await setSlot(page, 2).selectOption(builds[1].id)
    await expect(setSlot(page, 1).locator(`option[value="${builds[1].id}"]`)).toBeDisabled()

    const created = await createdSet(page, () => setSave(page).click())
    await expect(setFormBox(page)).toHaveCount(0)
    await expect(groupOptions(page, 'Build sets')).toHaveText(['Rush vs boom'])
    await expect(checkedOption(page)).toHaveText('Rush vs boom')
    await expect(page.getByTestId('set-member')).toHaveText(FORM_NAMES.slice(0, 2).map((name, i) => `${i + 1}. ${name}`))
    await expectSetUrl(page, created.id)
    expect(await storedSets(page)).toEqual({ version: 1, sets: [{ id: created.id, name: 'Rush vs boom', editSecret: created.editSecret, revision: 1, updatedAt: created.updatedAt }] })

    const fresh = await freshPage(browser, baseURL)
    try {
      await openBuildSetLink(fresh.page, created.id)
      await expect(checkedOption(fresh.page)).toHaveText('Rush vs boom (shared)')
      await expect(fresh.page.getByTestId('set-member')).toHaveText(FORM_NAMES.slice(0, 2).map((name, i) => `${i + 1}. ${name}`))
    } finally {
      await fresh.close()
    }
  })

  test('with the active member edited it asks to discard before any request: cancel sends no POST and keeps the form, accept creates the set', async ({ page, request, client }) => {
    const builds = await savedBuilds(request, client)
    await seedMyBuilds(page, builds)
    await openPage(page)
    const posts = seen(page, 'request', isSetPost)
    await waitForRun(page, () => textarea(page).fill(EDITED_COPY_TEXT))
    await fillNewSet(page, 'Kept set', builds.slice(0, 1))

    const cancelled = answerDialog(page, false)
    await setSave(page).click()
    await expect.poll(() => cancelled).toEqual([`Discard your edits to "${DEFAULT.name}"?`])
    await page.waitForTimeout(500)
    expect(posts).toHaveLength(0)
    await expect(setFormBox(page)).toBeVisible()
    await expect(setName(page)).toHaveValue('Kept set')
    await expect(setSlot(page, 1)).toHaveValue(builds[0].id)

    answerDialog(page, true)
    const created = await createdSet(page, () => setSave(page).click())
    expect(posts).toHaveLength(1)
    await expectSetUrl(page, created.id)
    await expect(setFormBox(page)).toHaveCount(0)
  })

  test('a held create disables Save and a second activation sends no second POST', async ({ page, request, client }) => {
    const builds = await savedBuilds(request, client)
    await seedMyBuilds(page, builds)
    await openPage(page)
    const posts = seen(page, 'request', isSetPost)
    const release = await holdRequests(page, BUILD_SETS_PATH, 'POST')
    await fillNewSet(page, 'Held set', builds.slice(0, 1))
    await setSave(page).click()
    await expect.poll(() => posts.length).toBe(1)
    await expect(setSave(page)).toBeDisabled()

    await setName(page).press('Enter')
    await page.waitForTimeout(500)
    expect(posts).toHaveLength(1)
    const responded = page.waitForResponse((r) => isSetPost(r.request()))
    release()
    expect((await responded).status()).toBe(201)
    await expect(setFormBox(page)).toHaveCount(0)
  })

  for (const status of [429, 400]) {
    test(`a create refused with ${status} keeps the form and its input, shows a message, adds nothing, and leaves Save enabled`, async ({ page, request, client }) => {
      const builds = await savedBuilds(request, client)
      await seedMyBuilds(page, builds)
      await openPage(page)
      await page.route(`**${BUILD_SETS_PATH}`, (route) => (route.request().method() === 'POST' ? reply(status, { error: 'stubbed' }, { 'Retry-After': '60' })(route) : route.fallback()))
      await fillNewSet(page, 'Refused set', builds.slice(0, 2))
      await setSave(page).click()

      await expect(setError(page)).toHaveText(/\S/)
      await expect(setFormBox(page)).toBeVisible()
      await expect(setName(page)).toHaveValue('Refused set')
      await expect(setSlot(page, 1)).toHaveValue(builds[0].id)
      await expect(setSlot(page, 2)).toHaveValue(builds[1].id)
      await expect(setSave(page)).toBeEnabled()
      await expect(groupOptions(page, 'Build sets')).toHaveCount(0)
      expect(await rawSets(page)).toBeNull()
    })
  }

  test('with storage writes blocked the set is still created and opened, the save panel says the edit key was not stored, and Edit set works', async ({ page, request, client }) => {
    const source = await createSetFixture(request, MEMBERS.slice(0, 2), client)
    await blockStorageWrites(page)
    await openBuildSetLink(page, source.setId)
    const created = await createdSet(page, async () => {
      await newSetButton(page).click()
      await setName(page).fill('Unstored set')
      await setSlot(page, 1).selectOption(source.memberIds[0])
      await setSave(page).click()
    })

    await expectSetUrl(page, created.id)
    await expect(checkedOption(page)).toHaveText('Unstored set')
    await expect(page.getByTestId('save-panel').getByTestId('my-sets-unavailable')).toContainText('could not store the edit key')
    await expect(page.getByTestId('save-row').getByTestId('my-sets-unavailable')).toHaveCount(0)
    await expect(editSetButton(page)).toBeVisible()
    expect(await rawSets(page)).toBeNull()

    const responded = page.waitForResponse((r) => isSetPut(r.request()))
    await renameSet(page, 'Renamed unstored')
    expect((await responded).status()).toBe(200)
    await expect(checkedOption(page)).toHaveText('Renamed unstored')
  })

  test('with only templates, then only a ?b= link, in the library it says there is no build to offer and Save stays disabled', async ({ page, request, client }) => {
    await openPage(page)
    await newSetButton(page).click()
    await setName(page).fill('No builds')
    await expect(page.getByTestId('set-form-empty')).toBeVisible()
    await expect(setSave(page)).toBeDisabled()

    const linked = await postBuild(request, saveBody('Linked build'), client)
    await openSavedBuild(page, (await linked.json()).id)
    await expect(groupOptions(page, 'Opened links')).toHaveCount(1)
    await newSetButton(page).click()
    await setName(page).fill('No builds')
    await expect(page.getByTestId('set-form-empty')).toBeVisible()
    await expect(setSave(page)).toBeDisabled()
  })

  test('a set created but failing to open shows the set failure message and stays in My sets and under Build sets', async ({ page, request, client }) => {
    const builds = await savedBuilds(request, client)
    await seedMyBuilds(page, builds)
    await openPage(page)
    await page.route(
      (url) => url.pathname.startsWith(`${BUILD_SETS_PATH}/`),
      (route) => (route.request().method() === 'GET' ? reply(500)(route) : route.fallback()),
    )
    const created = await createdSet(page, async () => {
      await fillNewSet(page, 'Unopened set', builds.slice(0, 1))
      await setSave(page).click()
    })

    await expect(loadError(page)).toHaveText('That build set could not be loaded. The current build is unchanged.')
    await expect(groupOptions(page, 'Build sets')).toHaveText(['Unopened set'])
    expect((await storedSets(page)).sets.map((set: { id: string }) => set.id)).toEqual([created.id])
  })
})

test.describe('Edit set shown', () => {
  test('only for an open set that is mine: not unopened, not by link in a fresh context; new-set shows in every state', async ({ page, browser, baseURL, request, client }) => {
    const { set } = await openMineSet(page, request, client)
    await expect(newSetButton(page)).toBeVisible()

    const fresh = await freshPage(browser, baseURL)
    try {
      await openBuildSetLink(fresh.page, set.id)
      await expect(fresh.page.getByTestId('set-member-picker')).toBeVisible()
      await expect(editSetButton(fresh.page)).toHaveCount(0)
      await expect(newSetButton(fresh.page)).toBeVisible()
      await fresh.page.goto(AOE4_PAGE)
      await expect(editSetButton(fresh.page)).toHaveCount(0)
    } finally {
      await fresh.close()
    }

    await waitForRun(page, () => select(page).selectOption(`template:${listBuilds()[1].name}`))
    await expect(editSetButton(page)).toHaveCount(0)
    await expect(newSetButton(page)).toBeVisible()
    await select(page).selectOption(`set:${set.id}`)
    await expect(editSetButton(page)).toBeVisible()
  })

  for (const refusal of [
    { status: 403, label: 'a secret the server does not match', stub: false },
    { status: 401, label: 'a stubbed 401', stub: true },
  ]) {
    test(`a write refused with ${refusal.status} (${refusal.label}) closes the form, shows a message, removes Edit set, marks the set shared and leaves My sets unchanged`, async ({ page, request, client }) => {
      const builds = await savedBuilds(request, client)
      const set = await createSetAs(request, builds.slice(0, 2).map((build) => build.id), client)
      await seedMySets(page, [stored(set.id, FIXTURE_SET_NAME, refusal.stub ? set.editSecret : 'e'.repeat(43))])
      if (refusal.stub) await page.route(`**${buildSetUrl(set.id)}`, (route) => (route.request().method() === 'PUT' ? reply(401)(route) : route.fallback()))
      await openBuildSetLink(page, set.id)
      const before = await rawSets(page)

      await renameSet(page, 'Refused rename')
      await expect(setFormBox(page)).toHaveCount(0)
      await expect(setError(page)).toHaveText(/\S/)
      await expect(editSetButton(page)).toHaveCount(0)
      await expect(newSetButton(page)).toBeVisible()
      await expect(checkedOption(page)).toHaveText(`${FIXTURE_SET_NAME} (shared)`)
      expect(await rawSets(page)).toBe(before)
    })
  }
})

test.describe('Edit set', () => {
  test('a rename prefills the name and members, sends one PUT with the secret and revision, renames the entry and storage, reopens nothing, keeps edits, and a second rename uses the new revision', async ({ page, browser, baseURL, request, client }) => {
    const { builds, set } = await openMineSet(page, request, client)
    await waitForRun(page, () => textarea(page).fill(EDITED_COPY_TEXT))
    const puts = seen(page, 'request', isSetPut)
    const memberGets = seen(page, 'request', isNamedGet)
    const posts = seen(page, 'request', isSimulatePost)
    const [gets, runs] = [memberGets.length, posts.length]

    await editSetButton(page).click()
    await expect(setName(page)).toHaveValue(FIXTURE_SET_NAME)
    await expect(setSlot(page, 1)).toHaveValue(builds[0].id)
    await expect(setSlot(page, 2)).toHaveValue(builds[1].id)
    await expect(setSlot(page, 3)).toHaveValue('')
    await setName(page).fill('Renamed set')
    const responded = page.waitForResponse((r) => isSetPut(r.request()))
    await setSave(page).click()
    const first = await (await responded).json()
    await expect(setFormBox(page)).toHaveCount(0)

    expect(puts).toHaveLength(1)
    expect(puts[0].headers()['authorization']).toBe(`Bearer ${set.editSecret}`)
    expect(puts[0].headers()['if-match']).toBe(revisionEtag(1))
    await expect(checkedOption(page)).toHaveText('Renamed set (edited)')
    expect((await storedSets(page)).sets).toEqual([{ id: set.id, name: 'Renamed set', editSecret: set.editSecret, revision: first.revision, updatedAt: first.updatedAt }])
    await page.waitForTimeout(AUTO_RUN_DEBOUNCE_MS + 500)
    expect([memberGets.length, posts.length]).toEqual([gets, runs])
    await expect(textarea(page)).toHaveValue(EDITED_COPY_TEXT)

    await renameSet(page, 'Renamed twice')
    await expect(checkedOption(page)).toHaveText('Renamed twice (edited)')
    expect(puts).toHaveLength(2)
    expect(puts[1].headers()['if-match']).toBe(revisionEtag(first.revision))

    const fresh = await freshPage(browser, baseURL)
    try {
      await openBuildSetLink(fresh.page, set.id)
      await expect(checkedOption(fresh.page)).toHaveText('Renamed twice (shared)')
    } finally {
      await fresh.close()
    }
  })

  for (const change of [
    { label: 'replacing a member', start: 2, activate: 2, picks: [2, 1, null], names: [2, 1], active: 2 },
    { label: 'removing a member', start: 3, activate: 2, picks: [0, null, 2], names: [0, 2], active: 1 },
    { label: 'adding a member', start: 2, activate: 1, picks: [0, 1, 2], names: [0, 1, 2], active: 1 },
  ]) {
    test(`${change.label} saves, reopens the set with the new members, keeps ?s= and the right active member`, async ({ page, browser, baseURL, request, client }) => {
      const { builds, set } = await openMineSet(page, request, client, change.start)
      await member(page, change.activate).click()
      await expect(member(page, change.activate)).toHaveAttribute('aria-pressed', 'true')

      await editSetButton(page).click()
      for (const [i, pick] of change.picks.entries()) await setSlot(page, i + 1).selectOption(pick === null ? '' : builds[pick].id)
      const responded = page.waitForResponse((r) => isSetPut(r.request()))
      await setSave(page).click()
      expect((await responded).status()).toBe(200)

      const labels = change.names.map((index, i) => `${i + 1}. ${FORM_NAMES[index]}`)
      await expect(page.getByTestId('set-member')).toHaveText(labels)
      await expect(member(page, change.active)).toHaveAttribute('aria-pressed', 'true')
      await expect(setFormBox(page)).toHaveCount(0)
      await expectSetUrl(page, set.id)

      const fresh = await freshPage(browser, baseURL)
      try {
        await openBuildSetLink(fresh.page, set.id)
        await expect(fresh.page.getByTestId('set-member')).toHaveText(labels)
      } finally {
        await fresh.close()
      }
    })
  }

  test('a member change with the active member edited asks to discard before the PUT: cancel sends none, accept saves', async ({ page, request, client }) => {
    const { builds } = await openMineSet(page, request, client)
    await waitForRun(page, () => textarea(page).fill(EDITED_COPY_TEXT))
    const puts = seen(page, 'request', isSetPut)
    await editSetButton(page).click()
    await setSlot(page, 2).selectOption(builds[2].id)

    const cancelled = answerDialog(page, false)
    await setSave(page).click()
    await expect.poll(() => cancelled).toEqual([`Discard your edits to "${FORM_NAMES[0]}"?`])
    await page.waitForTimeout(500)
    expect(puts).toHaveLength(0)
    await expect(setFormBox(page)).toBeVisible()

    answerDialog(page, true)
    const responded = page.waitForResponse((r) => isSetPut(r.request()))
    await setSave(page).click()
    expect((await responded).status()).toBe(200)
    expect(puts).toHaveLength(1)
    await expect(page.getByTestId('set-member')).toHaveText([`1. ${FORM_NAMES[0]}`, `2. ${FORM_NAMES[2]}`])
  })

  test('a member that failed to load is offered as an unavailable build in its slot and a rename keeps it in members', async ({ page, request, client }) => {
    const first = await createNamedFixture(request, MEMBERS[0], client)
    const set = await createSetAs(request, [first.id, MISSING_ID], client)
    await seedMySets(page, [stored(set.id, FIXTURE_SET_NAME, set.editSecret)])
    await openBuildSetLink(page, set.id)
    await editSetButton(page).click()
    await expect(setSlot(page, 2)).toHaveValue(MISSING_ID)
    await expect(setSlot(page, 2).locator('option:checked')).toHaveText('Unavailable build')

    const responded = page.waitForResponse((r) => isSetPut(r.request()))
    await setName(page).fill('Kept member')
    await setSave(page).click()
    expect((await responded).status()).toBe(200)
    const body = await (await request.get(buildSetUrl(set.id))).json()
    expect({ name: body.name, members: body.members }).toEqual({ name: 'Kept member', members: [first.id, MISSING_ID] })
  })
})

test.describe('Edit set conflict', () => {
  async function conflicted(page: Page, request: APIRequestContext, client: string) {
    const { builds, set } = await openMineSet(page, request, client)
    const other = await createSetAs(request, [builds[2].id], client, 'Second set')
    await seedMySets(page, [stored(set.id, FIXTURE_SET_NAME, set.editSecret), stored(other.id, 'Second set', other.editSecret)])
    await openBuildSetLink(page, set.id)
    const put = await putBuildSet(
      request,
      set.id,
      { name: 'Changed elsewhere', members: [builds[1].id, builds[0].id] },
      { Authorization: `Bearer ${set.editSecret}`, 'If-Match': revisionEtag(1) },
    )
    expect(put.status(), await put.text()).toBe(200)
    await renameSet(page, 'Local edit')
    return { set, other }
  }

  test('a 412 shows the message, closes the form, reloads the changed set, stores its name and revision, and the next save succeeds', async ({ page, request, client }) => {
    const { set } = await conflicted(page, request, client)

    await expect(setError(page)).toHaveText(SET_ERROR_412)
    await expect(setFormBox(page)).toHaveCount(0)
    await expect(checkedOption(page)).toHaveText('Changed elsewhere')
    await expect(page.getByTestId('set-member')).toHaveText([`1. ${FORM_NAMES[1]}`, `2. ${FORM_NAMES[0]}`])
    expect((await storedSets(page)).sets[0]).toMatchObject({ id: set.id, name: 'Changed elsewhere', revision: 2 })

    const puts = seen(page, 'request', isSetPut)
    const responded = page.waitForResponse((r) => isSetPut(r.request()))
    await renameSet(page, 'Local edit again')
    expect((await responded).status()).toBe(200)
    expect(puts[0].headers()['if-match']).toBe(revisionEtag(2))
    await expect(checkedOption(page)).toHaveText('Local edit again')
  })

  for (const trigger of [
    { label: 'the next set form open', act: (page: Page) => newSetButton(page).click() },
    { label: 'a member switch', act: (page: Page) => member(page, 2).click() },
    { label: 'a set choice', act: (page: Page, other: string) => select(page).selectOption(`set:${other}`) },
    { label: 'a set close', act: (page: Page) => select(page).selectOption(`template:${listBuilds()[1].name}`) },
  ]) {
    test(`the 412 message goes away on ${trigger.label}`, async ({ page, request, client }) => {
      const { other } = await conflicted(page, request, client)
      await expect(setError(page)).toHaveText(SET_ERROR_412)

      await trigger.act(page, other.id)
      await expect(setError(page)).toHaveCount(0)
    })
  }
})

test.describe('set form keyboard', () => {
  test('Enter in the name submits only when Save is enabled and never submits the run bar', async ({ page, request, client }) => {
    const builds = await savedBuilds(request, client)
    await seedMyBuilds(page, builds)
    await openPage(page)
    const posts = seen(page, 'request', isSetPost)
    const runs = seen(page, 'request', isSimulatePost)
    const loads = seen(page, 'request', (r) => r.isNavigationRequest())
    const [runsBefore, loadsBefore] = [runs.length, loads.length]

    await newSetButton(page).click()
    await setName(page).fill('Enter set')
    await expect(setSave(page)).toBeDisabled()
    await setName(page).press('Enter')
    await page.waitForTimeout(AUTO_RUN_DEBOUNCE_MS + 500)
    expect([posts.length, runs.length, loads.length]).toEqual([0, runsBefore, loadsBefore])

    await setSlot(page, 1).selectOption(builds[0].id)
    await setSlot(page, 2).selectOption(builds[1].id)
    const created = await createdSet(page, () => setName(page).press('Enter'))
    await expectSetUrl(page, created.id)
    await page.waitForTimeout(AUTO_RUN_DEBOUNCE_MS + 500)
    expect(posts).toHaveLength(1)
    expect(loads).toHaveLength(loadsBefore)
    expect(simulateDurations(runs.slice(runsBefore))).toEqual(DURATIONS.slice(0, 2).map(String).sort().map(Number))
  })

  for (const { kind, target } of [
    { kind: 'new', target: 'name' },
    { kind: 'new', target: 'a member select' },
    { kind: 'edit', target: 'name' },
    { kind: 'edit', target: 'a member select' },
  ] as const) {
    test(`Escape in the ${target} closes the ${kind} form and focuses ${kind}-set`, async ({ page, request, client }) => {
      await openMineSet(page, request, client)
      const opener = kind === 'new' ? newSetButton(page) : editSetButton(page)
      await opener.click()
      await expect(setFormBox(page)).toBeVisible()
      await (target === 'name' ? setName(page) : setSlot(page, 2)).focus()
      await page.keyboard.press('Escape')

      await expect(setFormBox(page)).toHaveCount(0)
      await expect(opener).toBeFocused()
    })
  }

  test('Tab from the name reaches member 1, 2, 3, Save and Cancel in that order', async ({ page, request, client }) => {
    const { builds } = await openMineSet(page, request, client)
    await editSetButton(page).click()
    await expect(setSave(page)).toBeEnabled()
    await expect(setSlot(page, 1)).toHaveValue(builds[0].id)
    await setName(page).focus()
    const order: (string | null)[] = []
    for (let i = 0; i < 5; i++) {
      await page.keyboard.press('Tab')
      order.push(await page.evaluate(() => (document.activeElement as HTMLElement).dataset.testid ?? null))
    }
    expect(order).toEqual(['set-member-1', 'set-member-2', 'set-member-3', 'set-save', 'set-cancel'])
  })
})

test.describe('set form layout and interplay', () => {
  test('at 1200 px with a set open and Edit set shown the run bar content stays within its viewport share and the save row does not wrap; with the form open the capped bar still holds', async ({ page, request, client }) => {
    await page.setViewportSize(MIN_SUPPORTED_VIEWPORT)
    await openMineSet(page, request, client, 3)
    const measure = () =>
      page.evaluate(() => {
        const bar = document.querySelector('[data-testid="run-bar"]')!
        const rowButtons = [...document.querySelectorAll('[data-testid="save-row"] > button')].map((b) => b.getBoundingClientRect())
        const row = document.querySelector('[data-testid="save-row"]')!.getBoundingClientRect()
        const setButtons = [...document.querySelectorAll('[data-testid="new-set"], [data-testid="edit-set"]')].map((b) => b.getBoundingClientRect())
        return {
          contentShare: bar.scrollHeight / window.innerHeight <= 0.4,
          barShare: bar.getBoundingClientRect().height / window.innerHeight <= 0.4,
          saveRowOneLine: row.height <= Math.max(...rowButtons.map((b) => b.height)) + 2,
          setButtonsOneLine: setButtons.length === 2 && Math.abs(setButtons[0].top - setButtons[1].top) < 2,
        }
      })

    await expect.poll(measure).toEqual({ contentShare: true, barShare: true, saveRowOneLine: true, setButtonsOneLine: true })
    await editSetButton(page).click()
    await expect(setFormBox(page)).toBeVisible()
    await expect.poll(async () => ({ ...(await measure()), contentShare: true })).toEqual({ contentShare: true, barShare: true, saveRowOneLine: true, setButtonsOneLine: true })
  })

  test('opening one set form closes the other', async ({ page, request, client }) => {
    await openMineSet(page, request, client)
    await newSetButton(page).click()
    await expect(setFormBox(page)).toHaveAttribute('aria-label', 'New set')
    await editSetButton(page).click()
    await expect(setFormBox(page)).toHaveCount(1)
    await expect(setFormBox(page)).toHaveAttribute('aria-label', 'Edit set')
    await newSetButton(page).click()
    await expect(setFormBox(page)).toHaveCount(1)
    await expect(setFormBox(page)).toHaveAttribute('aria-label', 'New set')
  })

  for (const name of ['copy', 'rename'] as const) {
    test(`an open Save as ${name === 'copy' ? 'copy' : 'Rename'} form stays open when a set form opens`, async ({ page, request, client }) => {
      const builds = await savedBuilds(request, client)
      await seedMyBuilds(page, builds)
      await openPage(page)
      if (name === 'rename') {
        await waitForRun(page, () => select(page).selectOption(`named:${builds[0].id}`))
        await page.getByTestId('rename-build').click()
      } else {
        await copyButton(page).click()
      }
      const nameForm = name === 'copy' ? copyForm(page) : page.getByTestId('rename-form')
      await expect(nameForm).toBeVisible()
      await newSetButton(page).click()
      await expect(setFormBox(page)).toBeVisible()
      await expect(nameForm).toBeVisible()
    })
  }

  test('an open New set form closes when another entry is chosen', async ({ page, request, client }) => {
    await openMineSet(page, request, client)
    await newSetButton(page).click()
    await expect(setFormBox(page)).toBeVisible()
    await waitForRun(page, () => select(page).selectOption(`template:${listBuilds()[1].name}`))
    await expect(setFormBox(page)).toHaveCount(0)
  })

  test('an open Edit set form closes when the active member is switched', async ({ page, request, client }) => {
    await openMineSet(page, request, client)
    await editSetButton(page).click()
    await expect(setFormBox(page)).toBeVisible()
    await member(page, 2).click()
    await expect(member(page, 2)).toHaveAttribute('aria-pressed', 'true')
    await expect(setFormBox(page)).toHaveCount(0)
  })

  test('new-set and edit-set are disabled while a set load is in flight and enabled after', async ({ page, request, client }) => {
    const { builds } = await openMineSet(page, request, client)
    const other = await createSetAs(request, [builds[2].id], client, 'Second set')
    await seedMySets(page, [stored(other.id, 'Second set', other.editSecret)])
    await page.goto(`${AOE4_PAGE}?s=${other.id}`)
    await expect(editSetButton(page)).toBeVisible()
    const release = await holdRequests(page, buildSetUrl(other.id), 'GET')
    await select(page).selectOption(`template:${listBuilds()[1].name}`)
    await select(page).selectOption(`set:${other.id}`)
    await expect(newSetButton(page)).toBeDisabled()
    await release()
    await expect(newSetButton(page)).toBeEnabled()
    await expect(editSetButton(page)).toBeEnabled()
  })
})

test.describe('leaving while a set save is held', () => {
  for (const kind of ['create', 'edit'] as const) {
    test(`a held ${kind} disables new-set, edit-set, the select and the picker; leaving aborts it and its late answer writes nothing`, async ({ page, request, client }) => {
      const errors = pageErrors(page)
      let before: string | null = null
      const failed = seen(page, 'requestfailed', kind === 'create' ? isSetPost : isSetPut)
      const sent = seen(page, 'request', kind === 'create' ? isSetPost : isSetPut)
      let release: () => void
      if (kind === 'create') {
        const builds = await savedBuilds(request, client)
        await seedMyBuilds(page, builds)
        await openPage(page)
        release = await holdRequests(page, BUILD_SETS_PATH, 'POST')
        await fillNewSet(page, 'Left set', builds.slice(0, 1))
      } else {
        const { set } = await openMineSet(page, request, client)
        release = await holdRequests(page, buildSetUrl(set.id), 'PUT')
        await editSetButton(page).click()
        await setName(page).fill('Left rename')
      }
      before = await rawSets(page)
      await setSave(page).click()
      await expect.poll(() => sent.length).toBe(1)

      await expect(select(page)).toBeDisabled()
      await expect(newSetButton(page)).toBeDisabled()
      if (kind === 'edit') {
        await expect(editSetButton(page)).toBeDisabled()
        await expect(member(page, 1)).toBeDisabled()
        await expect(member(page, 2)).toBeDisabled()
      }

      await page.locator('a[href="/"]').first().click()
      await page.waitForURL(/\/$/)
      release()
      await page.waitForTimeout(1000)
      expect(failed).toHaveLength(1)
      expect(await rawSets(page)).toBe(before)
      expect(errors).toEqual([])
    })
  }
})
