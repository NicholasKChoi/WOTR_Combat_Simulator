import { randomUUID } from 'crypto'
import { expect, type APIRequestContext, type Page, type Request } from '@playwright/test'
import { listBuilds } from '../lib/aoe4-build-order/builds'
import { MY_BUILDS_STORAGE_KEY } from '../components/apps/aoe4-build-order/my-builds-storage'
import { MY_SETS_STORAGE_KEY } from '../components/apps/aoe4-build-order/my-sets-storage'
import { revisionEtag } from '../lib/aoe4-build-order/named-builds'
import snapshot from '../data/aoe4-build-order/aoe4world/english.json'
import {
  AOE4_PAGE,
  BUILD_SETS_PATH,
  CHART_IDS,
  EDITED_COPY_TEXT,
  MIN_SUPPORTED_VIEWPORT,
  SIMULATE_PATH,
  SPLIT_VIEWPORT,
  WIDE_VIEWPORT,
  createNamedFixture,
  createSetAs,
  gatedTest,
  holdRequests,
  isNamedPut,
  namedBuildUrl,
  openBuildSetLink,
  openPage,
  openSavedBuild,
  postBuild,
  putBuildSet,
  reply,
  saveBody,
  saveCopy,
  setStoredPatch,
  switchToMember,
  waitForRun,
  type Created,
  type StoredKind,
} from './helpers'

const test = gatedTest('aoe4-data-patch')
test.describe.configure({ timeout: 120_000 })

const CURRENT = snapshot.source.patch
const OLDER = '17.0.12182'
const LONG_NAME = 'n'.repeat(100)
const MISSING_ID = 'MMMMMMMMMMMMMMMMMMMMMM'

const notice = (page: Page) => page.getByTestId('older-patch-notice')
const dataPatch = (page: Page) => page.getByTestId('data-patch')
const noticeText = async (page: Page) => (await notice(page).textContent()) ?? ''
const checkedOption = (page: Page) => page.getByTestId('build-order-select').locator('option:checked')
const textarea = (page: Page) => page.getByTestId('build-order-text')

const unique = (label: string) => `${label} ${randomUUID().slice(0, 8)}`
type Mine = { id: string; name: string; editSecret: string }

function seedMine(page: Page, storageKey: string, field: 'builds' | 'sets', items: Mine[]) {
  const entries = items.map(({ id, name, editSecret }) => ({ id, name, editSecret, revision: 1, updatedAt: '2026-12-01T00:00:00.000Z' }))
  return page.addInitScript(([key, raw]) => window.localStorage.setItem(key, raw), [storageKey, JSON.stringify({ version: 1, [field]: entries })])
}

const seedMyBuilds = (page: Page, builds: Mine[]) => seedMine(page, MY_BUILDS_STORAGE_KEY, 'builds', builds)
const seedMySets = (page: Page, sets: Mine[]) => seedMine(page, MY_SETS_STORAGE_KEY, 'sets', sets)

async function savedBuildId(request: APIRequestContext, client: string, name: string, patch: string | undefined): Promise<string> {
  const response = await postBuild(request, saveBody(name), client)
  const { id } = await response.json()
  setStoredPatch('builds', id, patch)
  return id
}

async function namedBuild(request: APIRequestContext, client: string, name: string, patch: string | undefined): Promise<Created> {
  const created = await createNamedFixture(request, saveBody(name), client)
  setStoredPatch('named-builds', created.id, patch)
  return created
}

async function setOf(request: APIRequestContext, client: string, name: string, members: string[], patch: string | undefined): Promise<Created> {
  const created = await createSetAs(request, members, client, name)
  setStoredPatch('build-sets', created.id, patch)
  return created
}

test.describe('the patch line', () => {
  const sources: { label: string; open: (page: Page, request: APIRequestContext, client: string) => Promise<string> }[] = [
    {
      label: 'the default build',
      open: async (page) => {
        await openPage(page)
        return listBuilds()[0].name
      },
    },
    {
      label: 'a ?b= build',
      open: async (page, request, client) => {
        const name = unique('Line link')
        await openSavedBuild(page, await savedBuildId(request, client, name, CURRENT))
        return name
      },
    },
    {
      label: 'a ?n= build',
      open: async (page, request, client) => {
        const name = unique('Line named')
        await page.goto(`${AOE4_PAGE}?n=${(await namedBuild(request, client, name, CURRENT)).id}`)
        return name
      },
    },
    {
      label: 'a ?s= set',
      open: async (page, request, client) => {
        const name = unique('Line set')
        const member = await namedBuild(request, client, unique('Line member'), CURRENT)
        await openBuildSetLink(page, (await setOf(request, client, name, [member.id], CURRENT)).id)
        return name
      },
    },
  ]

  for (const { label, open } of sources) {
    test(`${label} shows the data patch from the snapshot, directly after the Results heading`, async ({ page, request, client }) => {
      const name = await open(page, request, client)
      await expect(checkedOption(page)).toContainText(name)
      await expect(dataPatch(page)).toHaveText(`Game data: patch ${CURRENT}`)
      const next = await page.getByTestId('results-heading').evaluate((heading) => (heading.nextElementSibling as HTMLElement | null)?.dataset.testid)
      expect(next).toBe('data-patch')
    })
  }

  test('it shows before any result exists, while the first run is held', async ({ page }) => {
    const release = await holdRequests(page, SIMULATE_PATH, 'POST')
    try {
      await page.goto(AOE4_PAGE)
      await expect(dataPatch(page)).toHaveText(`Game data: patch ${CURRENT}`)
      for (const id of CHART_IDS) await expect(page.getByTestId(id)).toHaveCount(0)
    } finally {
      release()
    }
  })
})

test.describe('the older-patch notice', () => {
  const records = [
    { label: 'a ?b= build', record: 'link' },
    { label: 'a named build', record: 'named' },
    { label: 'a set', record: 'set' },
  ] as const

  async function openRecord(page: Page, request: APIRequestContext, client: string, record: (typeof records)[number]['record'], name: string, patch: string | undefined) {
    if (record === 'link') return openSavedBuild(page, await savedBuildId(request, client, name, patch))
    const member = await namedBuild(request, client, record === 'set' ? unique('Record member') : name, record === 'set' ? CURRENT : patch)
    if (record === 'named') return page.goto(`${AOE4_PAGE}?n=${member.id}`)
    return openBuildSetLink(page, (await setOf(request, client, name, [member.id], patch)).id)
  }

  for (const { label, record } of records) {
    test(`${label} saved on another patch names itself, its recorded patch and the current patch`, async ({ page, request, client }) => {
      const name = unique('Older record')
      await openRecord(page, request, client, record, name, OLDER)
      await expect(notice(page)).toBeVisible()
      await expect(notice(page)).toContainText(name)
      await expect(notice(page)).toContainText(OLDER)
      await expect(notice(page)).toContainText(CURRENT)
    })

    for (const [what, patch] of [
      ['no recorded patch', undefined],
      ['the current patch', CURRENT],
    ] as const) {
      test(`${label} with ${what} shows no notice`, async ({ page, request, client }) => {
        const name = unique('Quiet record')
        await openRecord(page, request, client, record, name, patch)
        await expect(checkedOption(page)).toContainText(name)
        await expect(dataPatch(page)).toBeVisible()
        await expect(notice(page)).toHaveCount(0)
      })
    }
  }

  async function openOlderMine(page: Page, request: APIRequestContext, client: string, name: string) {
    const created = await namedBuild(request, client, name, OLDER)
    await seedMyBuilds(page, [{ id: created.id, name, editSecret: created.editSecret }])
    await openPage(page)
    await page.getByTestId('build-order-select').selectOption(`named:${created.id}`)
    await expect(notice(page)).toContainText(name)
    return created
  }

  test('editing the older named build keeps the notice, a template removes it, choosing the build again brings it back, and Rename keeps it with the new name', async ({ page, request, client }) => {
    const name = unique('Lifetime')
    const created = await openOlderMine(page, request, client, name)

    await waitForRun(page, () => textarea(page).fill(EDITED_COPY_TEXT))
    await expect(checkedOption(page)).toHaveText(`${name} (edited)`)
    await expect(notice(page)).toContainText(name)

    page.once('dialog', (dialog) => dialog.accept())
    await page.getByTestId('build-order-select').selectOption(`template:${listBuilds()[0].name}`)
    await expect(checkedOption(page)).not.toContainText(name)
    await expect(notice(page)).toHaveCount(0)

    await page.getByTestId('build-order-select').selectOption(`named:${created.id}`)
    await expect(notice(page)).toContainText(name)

    const renamed = `${name} renamed`
    await page.getByTestId('rename-build').click()
    await page.getByTestId('rename-name').fill(renamed)
    const responded = page.waitForResponse((r) => r.request().method() === 'PATCH' && new URL(r.url()).pathname === namedBuildUrl(created.id))
    await page.getByTestId('rename-form').getByRole('button', { name: 'Save name', exact: true }).click()
    await responded
    await expect(checkedOption(page)).toHaveText(renamed)
    await expect(notice(page)).toContainText(renamed)
    await expect(notice(page)).toContainText(OLDER)
  })

  test('Save a new version removes the build from the notice, and a reload shows none', async ({ page, request, client }) => {
    const name = unique('Version save')
    const created = await openOlderMine(page, request, client, name)
    await waitForRun(page, () => textarea(page).fill(EDITED_COPY_TEXT))
    await expect(notice(page)).toContainText(name)

    const saved = page.waitForResponse((r) => isNamedPut(r.request()))
    await page.getByTestId('save-build').click()
    await saved
    await expect(notice(page)).toHaveCount(0)

    await page.goto(`${AOE4_PAGE}?n=${created.id}`)
    await expect(checkedOption(page)).toContainText(name)
    await expect(notice(page)).toHaveCount(0)
  })

  test('Save as copy of the edited older build selects a copy that shows no notice', async ({ page, request, client }) => {
    const name = unique('Copy source')
    await openOlderMine(page, request, client, name)
    await waitForRun(page, () => textarea(page).fill(EDITED_COPY_TEXT))
    await expect(notice(page)).toContainText(name)

    const copyName = unique('Copy made')
    await saveCopy(page, copyName)
    await expect(checkedOption(page)).toHaveText(copyName)
    await expect(notice(page)).toHaveCount(0)
  })
})

test.describe('the older-patch notice on sets', () => {
  const SET_NAME = 'Opening set'
  const OLDER_MEMBER = 'Older member'
  const CURRENT_MEMBER = 'Current member'

  const isSetGet = (r: Request) => new URL(r.url()).pathname.startsWith(`${BUILD_SETS_PATH}/`) && r.method() === 'GET'
  const isSetPut = (r: Request) => new URL(r.url()).pathname.startsWith(`${BUILD_SETS_PATH}/`) && r.method() === 'PUT'
  const order = (text: string, ...names: string[]) => names.map((name) => text.indexOf(name))

  async function openOlderSet(page: Page, request: APIRequestContext, client: string, withMissingMember = false) {
    const older = await namedBuild(request, client, OLDER_MEMBER, OLDER)
    const current = await namedBuild(request, client, CURRENT_MEMBER, CURRENT)
    const members = [older.id, current.id, ...(withMissingMember ? [MISSING_ID] : [])]
    const set = await setOf(request, client, SET_NAME, members, OLDER)
    await seedMyBuilds(page, [
      { id: older.id, name: OLDER_MEMBER, editSecret: older.editSecret },
      { id: current.id, name: CURRENT_MEMBER, editSecret: current.editSecret },
    ])
    await seedMySets(page, [{ id: set.id, name: SET_NAME, editSecret: set.editSecret }])
    await openBuildSetLink(page, set.id)
    await page.getByTestId('edit-set').waitFor()
    return { older, current, set }
  }

  test('an older set with one older member lists the set, then only the older member; a member switch and an unavailable member change nothing', async ({ page, request, client }) => {
    await openOlderSet(page, request, client, true)
    const before = await noticeText(page)
    const [setAt, olderAt] = order(before, SET_NAME, OLDER_MEMBER)
    expect(setAt).toBeGreaterThanOrEqual(0)
    expect(olderAt).toBeGreaterThan(setAt)
    expect(before).not.toContain(CURRENT_MEMBER)
    expect(before).not.toContain('unavailable')

    await switchToMember(page, 2)
    await expect(page.getByTestId('set-member-picker')).toHaveValue('2')
    expect(await noticeText(page)).toBe(before)
  })

  async function renameSet(page: Page, name: string) {
    await page.getByTestId('edit-set').click()
    await page.getByTestId('set-name').fill(name)
    await page.getByTestId('set-save').click()
  }

  test('Edit set that changes only the name removes the set from the notice, keeps the member and does not re-read the set', async ({ page, request, client }) => {
    await openOlderSet(page, request, client)
    await expect(notice(page)).toContainText(SET_NAME)
    const reads: Request[] = []
    page.on('request', (r) => isSetGet(r) && reads.push(r))

    const responded = page.waitForResponse((r) => isSetPut(r.request()))
    await renameSet(page, 'Renamed set')
    await responded
    await expect(page.getByTestId('set-form')).toHaveCount(0)
    await expect(notice(page)).toContainText(OLDER_MEMBER)
    await expect(notice(page)).not.toContainText(SET_NAME)
    await expect(notice(page)).not.toContainText('Renamed set')
    expect(reads).toHaveLength(0)
  })

  test('a set save refused for its edit secret leaves the notice as it was', async ({ page, request, client }) => {
    await openOlderSet(page, request, client)
    const before = await noticeText(page)
    await page.route(`**${BUILD_SETS_PATH}/*`, (route) => (route.request().method() === 'PUT' ? reply(403)(route) : route.fallback()))

    const responded = page.waitForResponse((r) => isSetPut(r.request()))
    await renameSet(page, 'Refused rename')
    await responded
    await expect(page.getByTestId('set-form-error')).toBeVisible()
    expect(await noticeText(page)).toBe(before)
  })

  test('a set save on a stale revision shows the notice the re-read set gives, unchanged when the re-read set is still on the older patch', async ({ page, request, client }) => {
    const { set } = await openOlderSet(page, request, client)
    const before = await noticeText(page)
    const reads: Request[] = []
    page.on('request', (r) => isSetGet(r) && reads.push(r))

    await putBuildSet(
      request,
      set.id,
      { name: SET_NAME, members: (await (await request.get(`${BUILD_SETS_PATH}/${set.id}`)).json()).members },
      { Authorization: `Bearer ${set.editSecret}`, 'If-Match': revisionEtag(1) },
    )
    setStoredPatch('build-sets', set.id, OLDER)

    await renameSet(page, 'Stale rename')
    await expect(page.getByTestId('set-form-error')).toBeVisible()
    await expect.poll(() => reads.length).toBeGreaterThan(0)
    await expect(page.getByTestId('edit-set')).toBeEnabled()
    expect(await noticeText(page)).toBe(before)
  })

  test('saving a member while the set is open removes that member from the notice and leaves the set', async ({ page, request, client }) => {
    await openOlderSet(page, request, client)
    await expect(notice(page)).toContainText(OLDER_MEMBER)
    await waitForRun(page, () => textarea(page).fill(EDITED_COPY_TEXT))

    const saved = page.waitForResponse((r) => isNamedPut(r.request()))
    await page.getByTestId('save-build').click()
    await saved
    await expect(notice(page)).not.toContainText(OLDER_MEMBER)
    await expect(notice(page)).toContainText(SET_NAME)
  })
})

test.describe('the older-patch notice layout', () => {
  const stubbedMissing = async (page: Page, id: string) => page.route(`**${namedBuildUrl(id)}`, (route) => (route.request().method() === 'GET' ? reply(404)(route) : route.fallback()))

  for (const viewport of [MIN_SUPPORTED_VIEWPORT, SPLIT_VIEWPORT, WIDE_VIEWPORT]) {
    test(`at ${viewport.width} px the notice sits above the split at its width, follows an error, never overflows and is skipped by Tab`, async ({ page, request, client }) => {
      await page.setViewportSize(viewport)
      const other = await namedBuild(request, client, unique('Layout other'), CURRENT)
      await seedMyBuilds(page, [{ id: other.id, name: 'Layout other', editSecret: other.editSecret }])
      await openSavedBuild(page, await savedBuildId(request, client, LONG_NAME, OLDER))
      await expect(notice(page)).toContainText(LONG_NAME)

      const measure = () =>
        page.evaluate(() => {
          const noticeEl = document.querySelector('[data-testid="older-patch-notice"]')!
          const split = document.querySelector('[data-testid="workbench-split"]')!
          const error = document.querySelector('[data-testid="saved-build-error"]')
          const [n, s] = [noticeEl.getBoundingClientRect(), split.getBoundingClientRect()]
          return {
            sameParent: noticeEl.parentElement === split.parentElement,
            above: Boolean(noticeEl.compareDocumentPosition(split) & Node.DOCUMENT_POSITION_FOLLOWING) && n.bottom <= s.top + 1,
            sameWidth: Math.abs(n.width - s.width) <= 1,
            afterError: error === null || Boolean(error.compareDocumentPosition(noticeEl) & Node.DOCUMENT_POSITION_FOLLOWING),
            pageOverflow: document.documentElement.scrollWidth > document.documentElement.clientWidth,
            noticeOverflow: noticeEl.scrollWidth > noticeEl.clientWidth,
          }
        })
      const expected = { sameParent: true, above: true, sameWidth: true, afterError: true, pageOverflow: false, noticeOverflow: false }
      await expect.poll(measure).toEqual(expected)

      await stubbedMissing(page, other.id)
      await page.getByTestId('build-order-select').selectOption(`named:${other.id}`)
      await expect(page.getByTestId('saved-build-error')).toBeVisible()
      await expect(notice(page)).toContainText(LONG_NAME)
      await expect.poll(measure).toEqual(expected)

      await page.evaluate(() => window.scrollTo({ top: document.documentElement.scrollHeight, behavior: 'instant' }))
      await expect
        .poll(() =>
          page.evaluate(() => {
            const runBar = document.querySelector('[data-testid="run-bar"]')!
            const gap = parseFloat(getComputedStyle(runBar).marginBottom)
            const { top, bottom } = document.querySelector('[data-testid="workbench-split"]')!.getBoundingClientRect()
            return Math.max(Math.abs(top - runBar.getBoundingClientRect().bottom - gap), Math.abs(bottom - window.innerHeight))
          }),
        )
        .toBeLessThanOrEqual(1)

      await page.getByTestId('build-order-select').focus()
      for (let press = 0; press < 40; press++) {
        await page.keyboard.press('Tab')
        const insideNotice = await page.evaluate(() => document.activeElement?.closest('[data-testid="older-patch-notice"]') !== null)
        expect(insideNotice, `Tab press ${press + 1}`).toBe(false)
      }
    })
  }
})
