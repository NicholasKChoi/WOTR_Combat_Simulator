import { expect, type APIRequestContext, type Page, type Request } from '@playwright/test'
import { listBuilds } from '../lib/aoe4-build-order/builds'
import { formatBuildOrderText } from '../lib/aoe4-build-order/parse-text'
import { MY_BUILDS_STORAGE_KEY } from '../components/apps/aoe4-build-order/my-builds-storage'
import { MY_SETS_STORAGE_KEY } from '../components/apps/aoe4-build-order/my-sets-storage'
import { SEARCH_TEMPLATE_STORAGE_KEY } from '../components/apps/aoe4-build-order/search-template-storage'
import {
  AOE4_PAGE,
  BUILD_SETS_PATH,
  FIXTURE_SET_NAME,
  MIN_SUPPORTED_VIEWPORT,
  NAMED_BUILDS_PATH,
  SPLIT_VIEWPORT,
  WIDE_VIEWPORT,
  acceptBeforeUnload,
  activeMemberPosition,
  bodyDuration,
  buildOrderFrom,
  buildSetUrl,
  createNamedFixture,
  createSetAs,
  expectNoRun,
  gatedTest,
  holdNextSimulate,
  holdRequests,
  isNamedPost,
  memberLabels,
  memberPicker,
  openBuildSetLink,
  openPage,
  reply,
  setMemberBody,
  showView,
  switchToMember,
  waitForRun,
  type Created,
} from './helpers'

const test = gatedTest('aoe4-page-search')
test.describe.configure({ timeout: 180_000 })

const DEFAULT = listBuilds()[0]
const DEFAULT_TEXT = formatBuildOrderText(DEFAULT)
// Two plain markers on the default build, so a row's text is this body with each marker replaced by the row's value.
const markedBody = ([v, w]: readonly string[]) => DEFAULT_TEXT.replace('at 9 vils build abbey', `at {${v}} vils build abbey`).replace('build mill with 3 from', `build mill with {${w}} from`)
const HOLE_NAMES = ['V', 'W']
const HOLE_VALUES = ['6..25', '1..5']
const TEMPLATE_BODY = markedBody(HOLE_NAMES)
// Past the default score times and float window, and not the page's default duration.
const TEMPLATE_DURATION = { text: '25:00', seconds: 1500 }
// About 50 ms a candidate, so a run of this budget is still in flight across several page actions.
const LONG_BUDGET = '100'
const NOT_SAVED = 'The best build could not be saved.'
const NOT_ADDED = 'The best build was saved to My builds but not added to the set.'
const MEMBERS = [setMemberBody('Alpha build', 300, 2), setMemberBody('Bravo build', 360, 3), setMemberBody('Charlie build', 420, 4)]

const byId = (page: Page, id: string) => page.getByTestId(id)
const select = (page: Page) => byId(page, 'build-order-select')
const checkedOption = (page: Page) => select(page).locator('option:checked')
const groupOptions = (page: Page, group: string) => select(page).locator(`optgroup[label="${group}"] option`)
const textarea = (page: Page) => byId(page, 'build-order-text')
const addToSet = (page: Page) => byId(page, 'search-add-to-set')
const addMessage = (page: Page) => byId(page, 'search-add-message')
const setSlot = (page: Page, slot: number) => byId(page, `set-member-${slot}`)

const isSetPut = (r: Request) => new URL(r.url()).pathname.startsWith(`${BUILD_SETS_PATH}/`) && r.method() === 'PUT'
const isNamedGet = (r: Request) => new URL(r.url()).pathname.startsWith(`${NAMED_BUILDS_PATH}/`) && r.method() === 'GET'

function seen(page: Page, matches: (r: Request) => boolean): Request[] {
  const found: Request[] = []
  page.on('request', (r) => {
    if (matches(r)) found.push(r)
  })
  return found
}

// Every dedicated worker the page creates, with whether its close event has fired.
function trackWorkers(page: Page): { closed: boolean }[] {
  const workers: { closed: boolean }[] = []
  page.on('worker', (worker) => {
    const tracked = { closed: false }
    workers.push(tracked)
    worker.on('close', () => {
      tracked.closed = true
    })
  })
  return workers
}

// Records every dialog's type and message and answers it.
function answerDialogs(page: Page, accept: boolean): string[] {
  const messages: string[] = []
  page.on('dialog', async (dialog) => {
    messages.push(`${dialog.type()}: ${dialog.message()}`)
    await (accept ? dialog.accept() : dialog.dismiss())
  })
  return messages
}

// A My builds or My sets entry as a save in this browser leaves it.
const storedEntry = ({ id, editSecret }: { id: string; editSecret: string }, name: string) => ({ id, name, editSecret, revision: 1, updatedAt: '2026-12-01T00:00:00.000Z' })

// Runs on every navigation, so a reload restores these entries.
const seedMyBuilds = (page: Page, builds: { saved: Created; name: string }[]) =>
  page.addInitScript(([key, raw]) => window.localStorage.setItem(key, raw), [MY_BUILDS_STORAGE_KEY, JSON.stringify({ version: 1, builds: builds.map(({ saved, name }) => storedEntry(saved, name)) })])

const seedMySet = (page: Page, set: Created) =>
  page.addInitScript(([key, raw]) => window.localStorage.setItem(key, raw), [MY_SETS_STORAGE_KEY, JSON.stringify({ version: 1, sets: [storedEntry(set, FIXTURE_SET_NAME)] })])

const storedEntries = (page: Page, key: string) => page.evaluate((storageKey) => JSON.parse(window.localStorage.getItem(storageKey) ?? 'null'), key)

async function openSearch(page: Page) {
  await showView(page, 'search')
  await expect(byId(page, 'search-panel')).toBeVisible()
}

async function fillTemplate(page: Page, budget = '20', names = HOLE_NAMES) {
  for (const [i, name] of names.entries()) {
    await byId(page, 'search-add-hole').click()
    await byId(page, 'search-hole-name').nth(i).fill(name)
    await byId(page, 'search-hole-values').nth(i).fill(HOLE_VALUES[i])
  }
  await byId(page, 'search-duration').locator('input').fill(TEMPLATE_DURATION.text)
  await byId(page, 'search-budget').fill(budget)
  await byId(page, 'search-body').fill(markedBody(names))
}

const readRun = (page: Page) =>
  page.evaluate(() => ({
    stop: document.querySelector('[data-testid="search-stop"]') !== null,
    reason: document.querySelector('[data-testid="search-stop-reason"]')?.textContent ?? null,
    summary: document.querySelector('[data-testid="search-summary"]')?.textContent ?? '',
    rows: document.querySelectorAll('[data-testid="search-row"]').length,
  }))

// Clicks Run and waits for the run to end with a stop reason and at least one row.
async function runToEnd(page: Page) {
  await byId(page, 'search-run').click()
  await expect.poll(async () => {
    const run = await readRun(page)
    return !run.stop && run.reason !== null && run.rows > 0
  }, { timeout: 90_000 }).toBe(true)
}

async function finishedSearch(page: Page) {
  await openSearch(page)
  await fillTemplate(page)
  await runToEnd(page)
}

const evaluatedOf = (summary: string) => Number(/Evaluated (\d+)/.exec(summary)?.[1] ?? NaN)

// Clicks Run and waits until the run is in flight with at least one row shown.
async function runUntilRow(page: Page) {
  await byId(page, 'search-run').click()
  await expect.poll(async () => {
    const run = await readRun(page)
    return run.stop && run.rows > 0
  }, { timeout: 60_000 }).toBe(true)
}

// The hole values of the first row, by hole name, read from the table.
const FIRST_ROW_SCRIPT = (table: Element) => {
  const headers = [...table.querySelectorAll('thead th')].map((th) => th.textContent ?? '')
  const row = table.querySelector('tbody tr')!
  return { V: row.children[headers.indexOf('V')].textContent ?? '', W: row.children[headers.indexOf('W')].textContent ?? '' }
}

const firstRowValues = (page: Page) => byId(page, 'search-table').evaluate(FIRST_ROW_SCRIPT)

const expandedBody = (values: { V: string; W: string }) => TEMPLATE_BODY.replace('{V}', values.V).replace('{W}', values.W)

async function namedPostResponse(page: Page, action: () => Promise<unknown>): Promise<{ request: Request; created: Created }> {
  const responded = page.waitForResponse((r) => isNamedPost(r.request()))
  await action()
  const response = await responded
  expect(response.status(), await response.text()).toBe(201)
  return { request: response.request(), created: (await response.json()) as Created }
}

// Opens a set of `count` members; an owned set and its members are seeded into My sets and My builds.
async function openSet(page: Page, request: APIRequestContext, client: string, count = 2, owned = true) {
  const builds: Created[] = []
  for (const body of MEMBERS.slice(0, count)) builds.push(await createNamedFixture(request, body, client))
  const set = await createSetAs(request, builds.map((build) => build.id), client)
  if (owned) {
    await seedMyBuilds(page, builds.map((saved, i) => ({ saved, name: MEMBERS[i].buildOrder.name })))
    await seedMySet(page, set)
  }
  await openBuildSetLink(page, set.id)
  await expect(byId(page, 'edit-set')).toHaveCount(owned ? 1 : 0)
  return { builds, set }
}

async function setMembers(request: APIRequestContext, id: string): Promise<{ name: string; members: string[] }> {
  return (await request.get(buildSetUrl(id))).json()
}

test.describe('the Search view', () => {
  test('Search is the third toggle button; it shows the panel alone, and Text and Table hide it without unmounting it', async ({ page }) => {
    const workers = trackWorkers(page)
    await openPage(page)
    await expect(page.getByRole('group', { name: 'Editor view' }).getByRole('button')).toHaveText(['Text', 'Table', 'Search'])
    await expect(byId(page, 'editor-view-search')).toHaveAttribute('aria-pressed', 'false')
    await expect(byId(page, 'search-panel')).toHaveCount(0)

    await openSearch(page)
    await expect(byId(page, 'editor-view-search')).toHaveAttribute('aria-pressed', 'true')
    await expect(textarea(page)).toHaveCount(0)
    await expect(byId(page, 'step-table')).toHaveCount(0)
    await expect(byId(page, 'search-body')).toHaveValue(DEFAULT_TEXT)
    await page.waitForTimeout(500)
    expect(workers).toHaveLength(0)

    await fillTemplate(page)
    await runToEnd(page)
    expect(workers).toHaveLength(1)
    const kept = () =>
      page.evaluate(() => ({
        hole: document.querySelectorAll<HTMLInputElement>('[data-testid="search-hole-name"]')[1]?.value,
        body: document.querySelector<HTMLTextAreaElement>('[data-testid="search-body"]')?.value,
        rows: [...document.querySelectorAll('[data-testid="search-row"]')].map((row) => row.textContent),
      }))
    const before = await kept()

    await showView(page, 'text')
    await expect(byId(page, 'search-panel')).toBeHidden()
    await expect(byId(page, 'search-panel')).toHaveCount(1)
    await expect(textarea(page)).toHaveValue(DEFAULT_TEXT)
    await showView(page, 'table')
    await expect(byId(page, 'search-panel')).toBeHidden()
    await expect(byId(page, 'step-table')).toBeVisible()

    await showView(page, 'search')
    expect(await kept()).toEqual({ ...before, hole: 'W', body: TEMPLATE_BODY })
  })

  test('a budget-20 search runs in one worker: an in-flight count between 0 and 20, never decreasing, rows best first, and the worker closes', async ({ page }) => {
    const workers = trackWorkers(page)
    await openPage(page)
    await openSearch(page)
    await fillTemplate(page)
    await page.evaluate(() => {
      const w = window as unknown as { counts: number[] }
      w.counts = []
      setInterval(() => {
        const summary = document.querySelector('[data-testid="search-summary"]')?.textContent
        if (summary) w.counts.push(Number(/Evaluated (\d+)/.exec(summary)?.[1]))
      }, 10)
    })

    await byId(page, 'search-run').click()
    await expect.poll(async () => {
      const run = await readRun(page)
      const n = evaluatedOf(run.summary)
      return run.stop ? (n > 0 && n < 20 ? 'in flight' : 'waiting') : `ended at ${n}`
    }, { timeout: 60_000, intervals: [20] }).toBe('in flight')

    await expect(byId(page, 'search-stop-reason')).toHaveText('Stopped: the budget was used up.', { timeout: 60_000 })
    const counts = await page.evaluate(() => (window as unknown as { counts: number[] }).counts)
    expect(counts.every((n, i) => i === 0 || n >= counts[i - 1])).toBe(true)
    await expect(byId(page, 'search-summary')).toHaveText('Evaluated 20 of 20')
    const scores = await byId(page, 'search-table').evaluate((table) => {
      const column = [...table.querySelectorAll('thead th')].findIndex((th) => th.textContent === 'Score')
      return [...table.querySelectorAll('tbody tr')].map((tr) => Number(tr.children[column].textContent))
    })
    expect(scores.length).toBeGreaterThan(1)
    expect(scores.every((score, i) => i === 0 || score <= scores[i - 1])).toBe(true)
    expect(workers).toHaveLength(1)
    await expect.poll(() => workers[0].closed).toBe(true)
  })

  test('each hole row lists a best score per scored value and a dash for the rest, emphasises the top value, and a new Run clears the scores and refills them', async ({ page }) => {
    await openPage(page)
    await finishedSearch(page)
    const readScores = () =>
      page.evaluate(() =>
        [...document.querySelectorAll('[data-testid="search-hole-scores"]')].map((list) => {
          const items = [...list.querySelectorAll('[data-testid="search-hole-score"]')].map((item) => ({
            text: item.textContent ?? '',
            top: item.getAttribute('data-top') === 'true',
            weight: Number(getComputedStyle(item).fontWeight),
            value: item.getAttribute('data-value') ?? '',
          }))
          return { items }
        }),
      )
    const readTable = () =>
      byId(page, 'search-table').evaluate((table) => {
        const headers = [...table.querySelectorAll('thead th')].map((th) => th.textContent ?? '')
        return [...table.querySelectorAll('tbody tr')].map((tr) => {
          const cell = (header: string) => tr.children[headers.indexOf(header)].textContent ?? ''
          return { V: cell('V'), W: cell('W'), score: cell('Score') }
        })
      })
    const rows = await readScores()
    expect(rows).toHaveLength(2)
    for (const [i, { items }] of rows.entries()) {
      expect(items).toHaveLength(i === 0 ? 20 : 5)
      const scored = items.filter(({ text }) => !text.endsWith('—'))
      expect(scored.length).toBeGreaterThan(0)
      expect(scored.every(({ text }) => Number.isFinite(Number(text.split(': ')[1])))).toBe(true)
      const top = items.filter(({ top }) => top)
      expect(top.length).toBeGreaterThan(0)
      const plain = items.filter(({ top }) => !top)
      expect(plain.length).toBeGreaterThan(0)
      expect(Math.min(...top.map(({ weight }) => weight))).toBeGreaterThan(Math.max(...plain.map(({ weight }) => weight)))
    }
    expect(rows.some(({ items }) => items.some(({ text }) => text.endsWith('—')))).toBe(true)

    const table = await readTable()
    expect(new Set(table.map(({ V }) => V)).size).toBeGreaterThan(1)
    const itemFor = (hole: number, value: string) => rows[hole].items.find((item) => item.value === value)!
    for (const row of table) {
      for (const [hole, value] of [[0, row.V], [1, row.W]] as const) {
        expect(itemFor(hole, value).text, `table row V=${row.V} W=${row.W}`).toMatch(/^\d+: -?\d+(\.\d+)?$/)
      }
    }
    for (const [hole, value] of [[0, table[0].V], [1, table[0].W]] as const) {
      const item = itemFor(hole, value)
      expect({ top: item.top, text: item.text }).toEqual({ top: true, text: `${value}: ${table[0].score}` })
    }

    await byId(page, 'search-run').click()
    await expect(byId(page, 'search-hole-score')).toHaveCount(0)
    await expect(byId(page, 'search-hole-score')).not.toHaveCount(0, { timeout: 30_000 })
  })

  test('the page stays responsive during a run: the duration field takes typed input while Stop is shown', async ({ page }) => {
    await openPage(page)
    await openSearch(page)
    await fillTemplate(page, LONG_BUDGET)
    await byId(page, 'search-run').click()
    await byId(page, 'duration-seconds').fill('777')
    expect(
      await page.evaluate(() => ({
        value: document.querySelector<HTMLInputElement>('[data-testid="duration-seconds"]')!.value,
        stop: document.querySelector('[data-testid="search-stop"]') !== null,
      })),
    ).toEqual({ value: '777', stop: true })
    await byId(page, 'search-stop').click()
  })

  test('Stop keeps the table and the count, closes the worker and reads stopped', async ({ page }) => {
    const workers = trackWorkers(page)
    await openPage(page)
    await openSearch(page)
    await fillTemplate(page, LONG_BUDGET)
    await runUntilRow(page)

    const summaryAtStop = await page.evaluate(() => { const summary = document.querySelector('[data-testid="search-summary"]')!.textContent ?? ''; document.querySelector<HTMLButtonElement>('[data-testid="search-stop"]')!.click(); return summary })
    await expect(byId(page, 'search-run')).toBeVisible()
    const stopped = await readRun(page)
    expect({ rows: stopped.rows > 0, kept: evaluatedOf(stopped.summary) >= evaluatedOf(summaryAtStop) }).toEqual({ rows: true, kept: true })
    await expect(byId(page, 'search-stop-reason')).toHaveText('Stopped before the budget was used up.')
    await page.waitForTimeout(1000)
    expect(await readRun(page)).toEqual(stopped)
    await expect.poll(() => workers[0]?.closed).toBe(true)
  })

  test('a run survives leaving the view and choosing another build: it keeps its rows and keeps running', async ({ page }) => {
    await openPage(page)
    await openSearch(page)
    await fillTemplate(page, '90')
    await runUntilRow(page)

    await showView(page, 'text')
    await expect(byId(page, 'editor-view-search')).toHaveText('Search (running)')
    // Reads the rows, chooses the build and reads them again in one task, so no progress message lands in between.
    const around = await page.evaluate(async (key) => {
      const rows = () => [...document.querySelectorAll('[data-testid="search-row"]')].map((row) => row.textContent)
      const before = rows()
      const choose = document.querySelector<HTMLSelectElement>('[data-testid="build-order-select"]')!
      choose.value = key
      choose.dispatchEvent(new Event('change', { bubbles: true }))
      await Promise.resolve()
      await Promise.resolve()
      return { before, after: rows(), chosen: choose.value }
    }, `template:${listBuilds()[1].name}`)
    expect(around.after).toEqual(around.before)
    await expect(checkedOption(page)).toHaveText(listBuilds()[1].name)
    await expect(byId(page, 'editor-view-search')).toHaveText('Search (running)')
    await expect(byId(page, 'editor-view-search')).toHaveText('Search', { timeout: 60_000 })
  })

  test('a template with no holes lists the issue at the holes field and returns to Run; the worker answered it', async ({ page }) => {
    const workers = trackWorkers(page)
    await openPage(page)
    await openSearch(page)
    await byId(page, 'search-run').click()
    await expect(byId(page, 'search-issue')).toHaveText(["Holes: no holes declared; add a '#search hole' line"])
    await expect(byId(page, 'search-holes')).toHaveAttribute('aria-invalid', 'true')
    await expect(byId(page, 'search-run')).toBeVisible()
    expect(workers).toHaveLength(1)
    await expect.poll(() => workers[0].closed).toBe(true)
  })

  test('the Holes section is visible with no rows, and Add hole swaps the empty-state line for the row labels', async ({ page }) => {
    await openPage(page)
    await openSearch(page)
    const holes = byId(page, 'search-holes')
    await expect(page.getByText('Holes', { exact: true })).toBeVisible()
    await expect(byId(page, 'search-holes-hint')).toBeVisible()
    await expect(byId(page, 'search-holes-hint')).toContainText('{NAME}')
    await expect(byId(page, 'search-holes-empty')).toBeVisible()
    await expect(holes.getByText('Name', { exact: true })).toHaveCount(0)
    expect((await holes.boundingBox())?.height ?? 0).toBeGreaterThan(0)

    await byId(page, 'search-add-hole').click()
    await expect(byId(page, 'search-holes-empty')).toHaveCount(0)
    for (const label of ['Name', 'Start']) await expect(holes.getByText(label, { exact: true })).toBeVisible()
    await expect(holes.getByText('Values', { exact: true })).toBeVisible()
    await expect(holes.getByText('(e.g. 6..25)', { exact: true })).toBeVisible()
  })

  test('Enter in a form field neither runs the search nor sends a simulate request', async ({ page }) => {
    const workers = trackWorkers(page)
    await openPage(page)
    await openSearch(page)
    await fillTemplate(page)
    await expectNoRun(page, async () => {
      await byId(page, 'search-budget').press('Enter')
    })
    await expectNoRun(page, () => byId(page, 'search-hole-name').first().press('Enter'))
    expect(workers).toHaveLength(0)
  })
})

test.describe('Apply', () => {
  test('puts the best row and the template duration in the editor, switches to Text, marks the build edited and sends that text and duration to the simulate route', async ({ page }) => {
    await openPage(page)
    await finishedSearch(page)
    const expected = expandedBody(await firstRowValues(page))

    const response = await waitForRun(page, () => byId(page, 'search-apply').click())
    await expect(byId(page, 'editor-view-text')).toHaveAttribute('aria-pressed', 'true')
    await expect(byId(page, 'search-panel')).toBeHidden()
    await expect(textarea(page)).toHaveValue(expected)
    await expect(byId(page, 'duration-seconds')).toHaveValue(String(TEMPLATE_DURATION.seconds))
    await expect(checkedOption(page)).toHaveText(`${DEFAULT.name} (edited)`)
    expect(bodyDuration(response.request())).toBe(TEMPLATE_DURATION.seconds)
    expect(response.request().postDataJSON().buildOrder).toEqual(buildOrderFrom(expected))
  })

  test('while a run is in flight applies the row shown at the click, and the run goes on', async ({ page }) => {
    await openPage(page)
    await openSearch(page)
    await fillTemplate(page, LONG_BUDGET)
    await runUntilRow(page)
    const shown = await page.evaluate((script) => {
      const table = document.querySelector('[data-testid="search-table"]')!
      const values = new Function('table', `return (${script})(table)`)(table) as { V: string; W: string }
      document.querySelector<HTMLButtonElement>('[data-testid="search-apply"]')!.click()
      return values
    }, FIRST_ROW_SCRIPT.toString())
    await expect(textarea(page)).toHaveValue(expandedBody(shown))
    await expect(byId(page, 'editor-view-search')).toHaveText('Search (running)')
  })
})

test.describe('Apply and Add to set while the page is busy', () => {
  test('do nothing while a build load is held, and act once it ends', async ({ page, request, client }) => {
    const mine = await createNamedFixture(request, MEMBERS[0], client)
    await seedMyBuilds(page, [{ saved: mine, name: 'Alpha build' }])
    await openPage(page)
    await finishedSearch(page)
    const posts = seen(page, isNamedPost)

    const release = await holdRequests(page, `${NAMED_BUILDS_PATH}/*`, 'GET', isNamedGet)
    const loading = page.waitForRequest(isNamedGet)
    await select(page).selectOption(`named:${mine.id}`)
    await loading
    await expect(select(page)).toBeDisabled()
    await addToSet(page).click()
    await byId(page, 'search-apply').click()
    await page.waitForTimeout(500)
    await expect(byId(page, 'editor-view-search')).toHaveAttribute('aria-pressed', 'true')
    await expect(byId(page, 'duration-seconds')).toHaveValue('1200')
    await expect(select(page)).toHaveAttribute('data-edited', 'false')
    await expect(addMessage(page)).toHaveCount(0)
    await expect(addToSet(page)).toHaveText('Add to set')
    expect(posts).toHaveLength(0)

    release()
    await expect(select(page)).toBeEnabled()
    const best = await firstRowValues(page)
    await byId(page, 'search-apply').click()
    await expect(textarea(page)).toHaveValue(expandedBody(best))
    await expect(byId(page, 'duration-seconds')).toHaveValue(String(TEMPLATE_DURATION.seconds))
    await showView(page, 'search')
    await namedPostResponse(page, () => addToSet(page).click())
  })
})

test.describe('Add to set', () => {
  test('with an owned open set with room appends the new build, keeps the set name and makes it the active member; a second click while adding sends nothing', async ({ page, request, client }) => {
    const { builds, set } = await openSet(page, request, client)
    await finishedSearch(page)
    const posts = seen(page, isNamedPost)

    const release = await holdRequests(page, NAMED_BUILDS_PATH, 'POST')
    const posted = page.waitForRequest(isNamedPost)
    await addToSet(page).click()
    await posted
    await expect(addToSet(page)).toHaveText('Adding…')
    await addToSet(page).evaluate((button: HTMLButtonElement) => button.click())
    await page.waitForTimeout(300)
    expect(posts).toHaveLength(1)
    await expect(addToSet(page)).toBeDisabled()
    await expect(select(page)).toBeDisabled()

    const put = page.waitForResponse((r) => isSetPut(r.request()))
    const { request: sent, created } = await namedPostResponse(page, async () => release())
    expect((await put).status()).toBe(200)
    expect(sent.postDataJSON().buildOrder.name).toBe('Alpha build search best')
    expect(sent.postDataJSON().durationSeconds).toBe(TEMPLATE_DURATION.seconds)

    const record = await setMembers(request, set.id)
    expect(record.members).toEqual([builds[0].id, builds[1].id, created.id])
    expect(record.name).toBe(FIXTURE_SET_NAME)
    await expect.poll(() => activeMemberPosition(page)).toBe(3)
    await expect(groupOptions(page, 'My builds')).toContainText(['Alpha build search best'])
    await expect(addToSet(page)).toHaveText('Add to set')
  })

  test('with the editor edited on the append path asks the discard confirm; cancel sends nothing, accept continues', async ({ page, request, client }) => {
    await openSet(page, request, client)
    await waitForRun(page, () => textarea(page).fill(`${DEFAULT_TEXT}\nproduce villager from capital-town-center`))
    await finishedSearch(page)
    const posts = seen(page, isNamedPost)

    const cancelled: string[] = []
    page.once('dialog', async (dialog) => {
      cancelled.push(`${dialog.type()}: ${dialog.message()}`)
      await dialog.dismiss()
    })
    await addToSet(page).click()
    await expect.poll(() => cancelled).toEqual(['confirm: Discard your edits to "Alpha build"?'])
    await page.waitForTimeout(500)
    expect(posts).toHaveLength(0)

    page.once('dialog', (dialog) => dialog.accept())
    await namedPostResponse(page, () => addToSet(page).click())
    await expect.poll(() => activeMemberPosition(page)).toBe(3)
  })

  test('with no open set and the editor edited asks nothing', async ({ page }) => {
    await openPage(page)
    await waitForRun(page, () => textarea(page).fill(`${DEFAULT_TEXT}\nproduce villager from capital-town-center`))
    await finishedSearch(page)
    const dialogs = answerDialogs(page, true)
    await namedPostResponse(page, () => addToSet(page).click())
    await expect(byId(page, 'set-form')).toBeVisible()
    expect(dialogs).toEqual([])
  })

  test.describe('the New set path', () => {
    test('with a template selected opens New set with the new build alone, listed in My builds; cancel then New set starts empty', async ({ page }) => {
      await openPage(page)
      await finishedSearch(page)
      const { request: sent, created } = await namedPostResponse(page, () => addToSet(page).click())
      expect(sent.postDataJSON().buildOrder.name).toBe(`${DEFAULT.name} search best`)
      await expect(byId(page, 'set-form')).toBeVisible()
      await expect(groupOptions(page, 'My builds')).toHaveText([`${DEFAULT.name} search best`])
      await expect(setSlot(page, 1)).toHaveValue(created.id)
      await expect(setSlot(page, 2)).toHaveValue('')

      await byId(page, 'set-cancel').click()
      await expect(byId(page, 'set-form')).toHaveCount(0)
      await byId(page, 'new-set').click()
      await expect(setSlot(page, 1)).toHaveValue('')
    })

    test('with a saved build opened from its link picks that build, then the new build', async ({ page, request, client }) => {
      const shared = await createNamedFixture(request, MEMBERS[0], client)
      await page.goto(`${AOE4_PAGE}?n=${shared.id}`)
      await expect(byId(page, 'auto-run-status')).toHaveAttribute('data-status', 'current')
      await finishedSearch(page)
      const { created } = await namedPostResponse(page, () => addToSet(page).click())
      await expect(setSlot(page, 1)).toHaveValue(shared.id)
      await expect(setSlot(page, 2)).toHaveValue(created.id)
    })

    for (const { label, count, owned } of [
      { label: 'an owned set of three members', count: 3, owned: true },
      { label: 'a set this browser does not own', count: 2, owned: false },
    ]) {
      test(`with ${label} sends no set write and opens New set with the active member and the new build`, async ({ page, request, client }) => {
        const { builds } = await openSet(page, request, client, count, owned)
        await finishedSearch(page)
        const puts = seen(page, isSetPut)
        const { created } = await namedPostResponse(page, () => addToSet(page).click())
        await page.waitForTimeout(500)
        expect(puts).toHaveLength(0)
        await expect(setSlot(page, 1)).toHaveValue(builds[0].id)
        await expect(setSlot(page, 2)).toHaveValue(created.id)
      })
    }

    test('replaces a New set form already open, and each Add to set prefills a fresh form with focus on its name', async ({ page, request, client }) => {
      const mine = await createNamedFixture(request, MEMBERS[0], client)
      await seedMyBuilds(page, [{ saved: mine, name: 'Alpha build' }])
      await openPage(page)
      await finishedSearch(page)
      await byId(page, 'new-set').click()
      await byId(page, 'set-name').fill('Typed set')
      await setSlot(page, 1).selectOption(mine.id)

      const first = await namedPostResponse(page, () => addToSet(page).click())
      await expect(byId(page, 'set-name')).toHaveValue('')
      await expect(setSlot(page, 1)).toHaveValue(first.created.id)
      await expect(byId(page, 'set-name')).toBeFocused()

      const second = await namedPostResponse(page, () => addToSet(page).click())
      await expect(setSlot(page, 1)).toHaveValue(second.created.id)
    })
  })

  test.describe('state that outlives the click', () => {
    test('after the New set path and a reload the new build is in My builds and renames with its stored edit key', async ({ page }) => {
      await openPage(page)
      await finishedSearch(page)
      const { created } = await namedPostResponse(page, () => addToSet(page).click())
      await page.reload()
      await expect(groupOptions(page, 'My builds')).toHaveText([`${DEFAULT.name} search best`])

      await waitForRun(page, () => select(page).selectOption(`named:${created.id}`))
      await byId(page, 'rename-build').click()
      await byId(page, 'rename-name').fill('Renamed best')
      const renamed = page.waitForResponse((r) => r.request().method() === 'PATCH' && r.url().endsWith(`${NAMED_BUILDS_PATH}/${created.id}`))
      await byId(page, 'rename-submit').click()
      const response = await renamed
      expect({ authorization: response.request().headers().authorization, status: response.status() }).toEqual({ authorization: `Bearer ${created.editSecret}`, status: 200 })
    })

    test('after the append path My sets holds the revision the PUT returned, and an Edit set save right after is answered 200', async ({ page, request, client }) => {
      const { set } = await openSet(page, request, client)
      await finishedSearch(page)
      const put = page.waitForResponse((r) => isSetPut(r.request()))
      await addToSet(page).click()
      const updated = await (await put).json()
      expect(updated.revision).toBe(2)
      await expect.poll(async () => (await storedEntries(page, MY_SETS_STORAGE_KEY)).sets.find((entry: { id: string }) => entry.id === set.id)?.revision).toBe(updated.revision)

      await expect(byId(page, 'edit-set')).toBeEnabled()
      await byId(page, 'edit-set').click()
      await byId(page, 'set-name').fill('Renamed set')
      const saved = page.waitForResponse((r) => isSetPut(r.request()))
      await byId(page, 'set-save').click()
      expect((await saved).status()).toBe(200)
      await expect.poll(() => activeMemberPosition(page)).toBe(3)
    })
  })

  test.describe('failures', () => {
    test('a POST answered 500 shows the fixed text, sends no set write and adds no build; a new Add to set clears it', async ({ page, request, client }) => {
      await openSet(page, request, client)
      await finishedSearch(page)
      const puts = seen(page, isSetPut)
      await page.route(`**${NAMED_BUILDS_PATH}`, (route) => (route.request().method() === 'POST' ? reply(500)(route) : route.fallback()))
      await addToSet(page).click()
      await expect(addMessage(page)).toHaveText(NOT_SAVED)
      await page.waitForTimeout(500)
      expect(puts).toHaveLength(0)
      await expect(groupOptions(page, 'My builds')).toHaveText(['Alpha build', 'Bravo build'])

      await page.unroute(`**${NAMED_BUILDS_PATH}`)
      const release = await holdRequests(page, NAMED_BUILDS_PATH, 'POST')
      const posted = page.waitForRequest(isNamedPost)
      await addToSet(page).click()
      await posted
      await expect(addMessage(page)).toHaveCount(0)
      release()
    })

    test('a POST answered 429 shows the rate-limit message that names the wait', async ({ page }) => {
      await openPage(page)
      await finishedSearch(page)
      await page.route(`**${NAMED_BUILDS_PATH}`, (route) => (route.request().method() === 'POST' ? reply(429, { error: 'slow' }, { 'Retry-After': '90' })(route) : route.fallback()))
      await addToSet(page).click()
      await expect(addMessage(page)).toHaveText('Too many saves. Try again in 2 minutes.')
    })

    test('a set PUT that fails shows the not-added text, keeps the new build in My builds and leaves the set members unchanged', async ({ page, request, client }) => {
      await openSet(page, request, client)
      await finishedSearch(page)
      await page.route(`**${BUILD_SETS_PATH}/*`, (route) => (route.request().method() === 'PUT' ? reply(500)(route) : route.fallback()))
      await namedPostResponse(page, () => addToSet(page).click())
      await expect(addMessage(page)).toHaveText(NOT_ADDED)
      await expect(groupOptions(page, 'My builds')).toContainText(['Alpha build search best'])
      await expect(memberPicker(page).locator('option')).toHaveText(memberLabels(['Alpha build', 'Bravo build']))
    })
  })
})

// Hole names are the table's column headers and cannot wrap, so these make the table wider than the Build column.
const WIDE_HOLE_NAMES = ['VillagersBeforeTheAbbeyOfKingsIsPlacedOnTheMap', 'BuildersSentToTheMillAtFourMinutesIntoTheGame']

test.describe('layout', () => {
  for (const viewport of [MIN_SUPPORTED_VIEWPORT, SPLIT_VIEWPORT, WIDE_VIEWPORT]) {
    test(`at ${viewport.width}px the panel and its table stay in the Build column, which does not scroll sideways, and a wide table scrolls in its own box`, async ({ page }) => {
      await page.setViewportSize(viewport)
      await openPage(page)
      await openSearch(page)
      await fillTemplate(page, '20', WIDE_HOLE_NAMES)
      await runToEnd(page)
      await expect
        .poll(() =>
          page.evaluate(() => {
            const rect = (el: Element) => el.getBoundingClientRect()
            const panel = document.querySelector('[data-testid="panel-build"]')!
            const columnEl = document.querySelector('[data-testid="build-column"]')!
            const column = rect(columnEl)
            const table = document.querySelector('[data-testid="search-table"]')!
            const box = table.parentElement!
            const inside = (r: DOMRect) => r.left >= column.left - 0.5 && r.right <= column.right + 0.5
            return {
              tableWiderThanColumn: rect(table).width > column.width,
              panelScrolls: panel.scrollWidth > panel.clientWidth,
              columnScrolls: columnEl.scrollWidth > columnEl.clientWidth,
              searchInside: inside(rect(document.querySelector('[data-testid="search-panel"]')!)),
              boxInside: inside(rect(box)),
              boxScrolls: box.scrollWidth > box.clientWidth,
            }
          }),
        )
        .toEqual({ tableWiderThanColumn: true, panelScrolls: false, columnScrolls: false, searchInside: true, boxInside: true, boxScrolls: true })
    })
  }
})

// V is used on two body lines (a step and an #if that reads it twice), W on one; the last line is a step the build text rejects, which Run reports as the one issue.
const USE_BODY = [TEMPLATE_BODY, '#if V + V', '#end', 'bogus step'].join('\n')
const bodyLinesWith = (body: string, pattern: RegExp) => body.split('\n').flatMap((line, i) => (pattern.test(line) ? [i + 1] : []))
const V_LINES = bodyLinesWith(USE_BODY, /\{V\}|#if V \+ V/)
const W_LINES = bodyLinesWith(USE_BODY, /\{W\}/)
const ISSUE_LINE = USE_BODY.split('\n').length

const gutter = (page: Page) =>
  page.evaluate(() =>
    [...document.querySelectorAll('[data-testid="search-body-gutter"] > span')].map((span) => ({
      use: span.getAttribute('data-hole-use') === 'true',
      issue: span.getAttribute('data-issue') === 'true',
      background: getComputedStyle(span).backgroundColor,
    })),
  )

const useLines = async (page: Page) => (await gutter(page)).flatMap((line, i) => (line.use ? [i + 1] : []))

async function focusInstantly(page: Page, id: string, nth = 0) {
  const target = byId(page, id).nth(nth)
  await target.evaluate((el) => el.scrollIntoView({ behavior: 'instant' }))
  await target.focus()
}

async function addHoleRows(page: Page, rows: [string, string][]) {
  for (const [i, [name, values]] of rows.entries()) {
    await byId(page, 'search-add-hole').click()
    await byId(page, 'search-hole-name').nth(i).fill(name)
    await byId(page, 'search-hole-values').nth(i).fill(values)
  }
}

test.describe('hole uses', () => {
  test('focusing a hole row marks the body lines that use it, in a colour of its own, and leaving the row or editing the body updates them', async ({ page }) => {
    await openPage(page)
    await openSearch(page)
    await byId(page, 'search-body').fill(USE_BODY)
    await addHoleRows(page, [['V', HOLE_VALUES[0]], ['W', HOLE_VALUES[1]]])
    await byId(page, 'search-run').click()
    await expect(byId(page, 'search-issue')).toHaveCount(1)
    await expect.poll(async () => (await gutter(page)).flatMap((line, i) => (line.issue ? [i + 1] : []))).toEqual([ISSUE_LINE])
    expect(V_LINES).toHaveLength(2)
    expect(W_LINES).toHaveLength(1)

    await expect.poll(() => useLines(page)).toEqual([])
    await focusInstantly(page, 'search-hole-values', 0)
    await expect.poll(() => useLines(page)).toEqual(V_LINES)
    const lines = await gutter(page)
    const backgrounds = [lines[V_LINES[0] - 1], lines[0], lines[ISSUE_LINE - 1]].map((line) => line.background)
    expect(new Set(backgrounds).size).toBe(3)

    await focusInstantly(page, 'search-hole-name', 0)
    await expect.poll(() => useLines(page)).toEqual(V_LINES)
    await focusInstantly(page, 'search-hole-start', 0)
    await expect.poll(() => useLines(page)).toEqual(V_LINES)
    await focusInstantly(page, 'search-hole-values', 1)
    await expect.poll(() => useLines(page)).toEqual(W_LINES)

    await byId(page, 'search-body').focus()
    await expect.poll(() => useLines(page)).toEqual([])

    await focusInstantly(page, 'search-hole-values', 1)
    await byId(page, 'search-body').evaluate((el: HTMLTextAreaElement) => {
      Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype, 'value')!.set!.call(el, `pad\n${el.value}`)
      el.dispatchEvent(new Event('input', { bubbles: true }))
    })
    await expect.poll(() => useLines(page)).toEqual(W_LINES.map((line) => line + 1))
  })

  test('pressing Remove on the focused row clears the marks, so the row that moves up into its index is not marked', async ({ page }) => {
    await openPage(page)
    await openSearch(page)
    await addHoleRows(page, [['V', HOLE_VALUES[0]], ['W', HOLE_VALUES[1]]])
    await byId(page, 'search-body').fill(USE_BODY)
    await focusInstantly(page, 'search-hole-values', 0)
    await expect.poll(() => useLines(page)).toEqual(V_LINES)
    await byId(page, 'search-hole-remove').nth(0).click()
    await expect(byId(page, 'search-hole')).toHaveCount(1)
    await expect(byId(page, 'search-hole-name')).toHaveValue('W')
    await expect.poll(() => useLines(page)).toEqual([])
  })

  test('each row shows its name use count, the same for a repeated name and 0 for a name the body never uses, which highlights nothing', async ({ page }) => {
    await openPage(page)
    await openSearch(page)
    await addHoleRows(page, [['V', HOLE_VALUES[0]], ['V', HOLE_VALUES[1]], ['W', '1..2']])
    await byId(page, 'search-body').fill(USE_BODY)
    const counts = byId(page, 'search-hole-uses')
    await expect(counts).toHaveText(['3 uses', '3 uses', '1 use'])
    await byId(page, 'search-hole-name').nth(2).fill('Unused')
    await expect(counts.nth(2)).toHaveText('0 uses')
    await focusInstantly(page, 'search-hole-values', 2)
    await expect.poll(() => useLines(page)).toEqual([])
    await byId(page, 'search-hole-name').nth(2).fill('')
    await expect(counts.nth(2)).toHaveText('')
  })
})

test.describe('combination count', () => {
  test('follows the rows values, says every combination fits only while the integer budget is at or above it, and reads — for a row with no values', async ({ page }) => {
    await openPage(page)
    await openSearch(page)
    await addHoleRows(page, [['V', '6..25'], ['W', '1..5']])
    const combinations = byId(page, 'search-combinations')
    await byId(page, 'search-budget').fill('1500')
    await expect(combinations).toContainText('100')
    await expect(combinations).toHaveAttribute('data-fits', 'true')
    await expect(combinations).toContainText('1500')

    await byId(page, 'search-budget').fill('50')
    await expect(combinations).not.toHaveAttribute('data-fits', /.*/)
    await expect(combinations).toHaveText('100')
    await byId(page, 'search-budget').fill('100')
    await expect(combinations).toHaveAttribute('data-fits', 'true')

    await byId(page, 'search-hole-values').nth(1).fill('1..4')
    await expect(combinations).toContainText('80')
    await byId(page, 'search-hole-values').nth(0).fill('')
    await expect(combinations).toHaveText('—')
    await expect(combinations).not.toHaveAttribute('data-fits', /.*/)
  })

  test('at the narrowest supported viewport the hole rows with counts do not make the panel scroll sideways', async ({ page }) => {
    await page.setViewportSize(MIN_SUPPORTED_VIEWPORT)
    await openPage(page)
    await openSearch(page)
    await addHoleRows(page, [[WIDE_HOLE_NAMES[0], '6..25'], [WIDE_HOLE_NAMES[1], '1..5']])
    await expect
      .poll(() =>
        page.evaluate(() => {
          const panel = document.querySelector('[data-testid="panel-build"]')!
          const column = document.querySelector('[data-testid="build-column"]')!
          return { panelScrolls: panel.scrollWidth > panel.clientWidth, columnScrolls: column.scrollWidth > column.clientWidth }
        }),
      )
      .toEqual({ panelScrolls: false, columnScrolls: false })
  })
})

// V drives one line, R the copies of a #repeat at the end; the value texts show in the marks.
const markBody = (blank = false) => `${DEFAULT_TEXT.replace('at 9 vils build abbey', 'at {V} vils build abbey')}${blank ? '\n' : ''}\n#repeat R\nproduce villager from capital-town-center\n#end`
const MARK_HOLES = [
  { name: 'V', values: '6..25' },
  { name: 'R', values: '1..3' },
]

async function fillMarkTemplate(page: Page, blank: boolean, holes: readonly { name: string; values: string }[]) {
  for (const [i, { name, values }] of holes.entries()) {
    await byId(page, 'search-add-hole').click()
    await byId(page, 'search-hole-name').nth(i).fill(name)
    await byId(page, 'search-hole-values').nth(i).fill(values)
  }
  await byId(page, 'search-duration').locator('input').fill(TEMPLATE_DURATION.text)
  await byId(page, 'search-budget').fill('20')
  await byId(page, 'search-body').fill(markBody(blank))
}

async function markedSearch(page: Page, blank = false, holes = MARK_HOLES) {
  await openSearch(page)
  await fillMarkTemplate(page, blank, holes)
  await runToEnd(page)
}

// The first row's hole values by name, the text its build expands to, and the 1-based lines a mark is expected on.
async function bestOfMarkSearch(page: Page, blank = false, holes = MARK_HOLES) {
  const values = await byId(page, 'search-table').evaluate((table) => {
    const headers = [...table.querySelectorAll('thead th')].map((th) => th.textContent ?? '')
    const row = table.querySelector('tbody tr')!
    return { V: Number(row.children[headers.indexOf('V')].textContent), R: Number(row.children[headers.indexOf('R')].textContent) }
  })
  const text = [
    DEFAULT_TEXT.replace('at 9 vils build abbey', `at ${values.V} vils build abbey`),
    ...(blank ? [''] : []),
    ...Array<string>(values.R).fill('produce villager from capital-town-center'),
  ].join('\n')
  const lines = text.split('\n')
  const vLine = lines.findIndex((line) => line.includes(`at ${values.V} vils build abbey`)) + 1
  const repeatLines = Array.from({ length: values.R }, (_, i) => lines.length - values.R + i + 1)
  const markText = new Map([[vLine, `V=${values.V} (${holes[0].values})`], ...repeatLines.map((line): [number, string] => [line, `R=${values.R} (${holes[1].values})`])])
  return { values, text, markText }
}

const lineMarks = (page: Page) => page.locator('[data-testid="build-order-line-mark"]')
const markedLineNumbers = (page: Page) => lineMarks(page).evaluateAll((marks) => marks.map((mark) => Number(mark.getAttribute('data-line'))))
const popover = (page: Page) => byId(page, 'build-order-annotation-popover')

async function hoverLine(page: Page, line: number) {
  const cell = page.locator(`[data-testid="build-order-line-annotation"][data-line="${line}"]`)
  await cell.evaluate((el) => el.scrollIntoView({ behavior: 'instant' }))
  await cell.hover()
}

async function caretOnLine(page: Page, line: number) {
  await page.mouse.move(0, 0)
  await textarea(page).evaluate((el: HTMLTextAreaElement, at) => {
    const offset = el.value.split('\n').slice(0, at - 1).reduce((sum, text) => sum + text.length + 1, 0)
    el.focus()
    el.setSelectionRange(offset, offset)
    el.dispatchEvent(new KeyboardEvent('keyup', { bubbles: true }))
  }, line)
}

test.describe('search marks after Apply', () => {
  async function applied(page: Page) {
    await openPage(page)
    await markedSearch(page)
    const best = await bestOfMarkSearch(page)
    await byId(page, 'search-apply').click()
    await expect(textarea(page)).toHaveValue(best.text)
    await expect(lineMarks(page)).toHaveCount(best.markText.size)
    return best
  }

  test('mark exactly the lines a hole drives with NAME=value (values), before any result arrives, on hover and on the caret line, and with the step annotation after the result', async ({ page }) => {
    await openPage(page)
    await markedSearch(page)
    const { text, markText } = await bestOfMarkSearch(page)

    const release = await holdNextSimulate(page)
    await byId(page, 'search-apply').click()
    await expect(textarea(page)).toHaveValue(text)
    await expect(lineMarks(page)).toHaveCount(markText.size)
    expect(await markedLineNumbers(page)).toEqual([...markText.keys()].sort((a, b) => a - b))

    const [vLine, repeatLine] = [...markText.keys()]
    const markRegex = (line: number) => new RegExp(`${markText.get(line)!.replace(/[().]/g, '\\$&')}$`)
    await expect(popover(page)).toHaveCount(0)
    await hoverLine(page, repeatLine)
    await expect(popover(page)).toHaveText(markRegex(repeatLine))
    await caretOnLine(page, vLine)
    await expect(popover(page)).toHaveText(markRegex(vLine))
    await caretOnLine(page, 1)
    await expect(popover(page)).toHaveCount(0)

    release()
    await expect(byId(page, 'auto-run-status')).toHaveAttribute('data-status', 'current')
    const both = page.locator(`[data-testid="build-order-line-annotation"][data-line="${vLine}"]`)
    await expect(both).toHaveAttribute('data-kind', /.+/)
    await expect(both.locator('[data-testid="build-order-line-mark"]')).toHaveCount(1)
  })

  test('a typed character clears the marks for good, and a second Apply shows them again', async ({ page }) => {
    const { text, markText } = await applied(page)
    await textarea(page).focus()
    await textarea(page).press('Control+End')
    await textarea(page).press('x')
    await expect(lineMarks(page)).toHaveCount(0)
    await textarea(page).press('Backspace')
    await expect(textarea(page)).toHaveValue(text)
    await expect(lineMarks(page)).toHaveCount(0)

    await showView(page, 'search')
    await byId(page, 'search-apply').click()
    await expect(lineMarks(page)).toHaveCount(markText.size)
  })

  test('selecting another entry clears the marks', async ({ page }) => {
    page.on('dialog', (dialog) => (dialog.type() === 'confirm' ? dialog.accept() : undefined))
    await applied(page)
    await select(page).selectOption(`template:${listBuilds()[1].name}`)
    await expect(lineMarks(page)).toHaveCount(0)
  })

  test('a reload shows none', async ({ page }) => {
    await applied(page)
    acceptBeforeUnload(page)
    await page.reload()
    await page.waitForLoadState('networkidle')
    await expect(lineMarks(page)).toHaveCount(0)
  })
})

test.describe('search marks after Add to set', () => {
  test('on the append path show on the reopened new member, whose text is the added best, and not again after selecting another member and back', async ({ page, request, client }) => {
    await openSet(page, request, client)
    await markedSearch(page)
    const { text, markText } = await bestOfMarkSearch(page)
    await namedPostResponse(page, () => addToSet(page).click())
    await expect.poll(() => activeMemberPosition(page)).toBe(3)
    await showView(page, 'text')
    await expect(textarea(page)).toHaveValue(text)
    await expect(lineMarks(page)).toHaveCount(markText.size)
    expect(await markedLineNumbers(page)).toEqual([...markText.keys()].sort((a, b) => a - b))

    await switchToMember(page, 1)
    await expect(textarea(page)).not.toHaveValue(text)
    await switchToMember(page, 3)
    await expect(textarea(page)).toHaveValue(text)
    await expect(lineMarks(page)).toHaveCount(0)
  })

  test('a best that does not round-trip through the saved build leaves the marks the editor shows as they were', async ({ page }) => {
    await openPage(page)
    await markedSearch(page, true)
    const { text, markText } = await bestOfMarkSearch(page, true)
    await byId(page, 'search-apply').click()
    await expect(textarea(page)).toHaveValue(text)
    await expect(lineMarks(page)).toHaveCount(markText.size)

    await showView(page, 'search')
    await namedPostResponse(page, () => addToSet(page).click())
    await showView(page, 'text')
    await expect(textarea(page)).toHaveValue(text)
    await expect(lineMarks(page)).toHaveCount(markText.size)
  })

  test('a failed save leaves the marks the editor shows as they were', async ({ page }) => {
    await openPage(page)
    await markedSearch(page)
    const { text, markText } = await bestOfMarkSearch(page)
    await byId(page, 'search-apply').click()
    await expect(textarea(page)).toHaveValue(text)
    await expect(lineMarks(page)).toHaveCount(markText.size)

    await showView(page, 'search')
    await page.route(`**${NAMED_BUILDS_PATH}`, (route) => (route.request().method() === 'POST' ? reply(500)(route) : route.fallback()))
    await addToSet(page).click()
    await expect(addMessage(page)).toHaveText(NOT_SAVED)
    await showView(page, 'text')
    await expect(lineMarks(page)).toHaveCount(markText.size)
  })
})

// R from 2, so the applied build has at least two adjacent marked lines.
const REPEAT_HOLES = [MARK_HOLES[0], { name: 'R', values: '2..3' }]

test.describe('search marks on adjacent lines', () => {
  async function appliedRepeat(page: Page) {
    await openPage(page)
    await markedSearch(page, false, REPEAT_HOLES)
    const best = await bestOfMarkSearch(page, false, REPEAT_HOLES)
    // While the simulate request is held a popover holds the mark alone, short enough to sit level with its line.
    const release = await holdNextSimulate(page)
    await byId(page, 'search-apply').click()
    await expect(textarea(page)).toHaveValue(best.text)
    await expect(lineMarks(page)).toHaveCount(best.markText.size)
    return { ...best, release }
  }

  test('with the caret on one marked line, hovering another shows one popover, the hovered line\'s, and leaving the cell shows none', async ({ page }) => {
    const { values, markText } = await appliedRepeat(page)
    expect(values.R).toBeGreaterThanOrEqual(2)
    const [, caretLine, hoveredLine] = [...markText.keys()]
    await caretOnLine(page, caretLine)
    await expect(popover(page)).toHaveCount(1)
    await hoverLine(page, hoveredLine)
    await expect(popover(page)).toHaveCount(1)
    await expect(popover(page)).toContainText(markText.get(hoveredLine)!)
    const nearer = () =>
      page.evaluate(
        ([caret, hovered]) => {
          const top = (line: number) => document.querySelector(`[data-testid="build-order-line-annotation"][data-line="${line}"]`)!.getBoundingClientRect().top
          const at = document.querySelector('[data-testid="build-order-annotation-popover"]')!.getBoundingClientRect().top
          return Math.abs(at - top(hovered)) < Math.abs(at - top(caret))
        },
        [caretLine, hoveredLine],
      )
    await expect.poll(nearer).toBe(true)
    await page.mouse.move(0, 0)
    await expect(popover(page)).toHaveCount(0)
  })

  test('the mark covers none of the started time on a line with a step annotation', async ({ page }) => {
    const { markText, release } = await appliedRepeat(page)
    release()
    await expect(byId(page, 'auto-run-status')).toHaveAttribute('data-status', 'current')
    const lines = [...markText.keys()]
    const cell = (line: number) => page.locator(`[data-testid="build-order-line-annotation"][data-line="${line}"]`)
    for (const line of lines) await expect(cell(line).getByTestId('step-started')).toHaveText(/\d+:\d\d/)
    const overlaps = () =>
      page.evaluate((marked) =>
        marked.map((line) => {
          const cellEl = document.querySelector(`[data-testid="build-order-line-annotation"][data-line="${line}"]`)!
          const range = document.createRange()
          range.selectNodeContents(cellEl.querySelector('[data-testid="step-started"]')!)
          const text = range.getBoundingClientRect()
          const mark = cellEl.querySelector('[data-testid="build-order-line-mark"]')!.getBoundingClientRect()
          return text.left < mark.right && mark.left < text.right && text.top < mark.bottom && mark.top < text.bottom
        }),
      lines,
      )
    await expect.poll(overlaps).toEqual(lines.map(() => false))
  })
})

test.describe('the saved template', () => {
  const OTHER_BUILD = listBuilds()[1]
  const STORED_PAST = 500
  const storedText = async (page: Page): Promise<string | null> => (await storedEntries(page, SEARCH_TEMPLATE_STORAGE_KEY))?.text ?? null
  const holeRows = (page: Page) =>
    page.getByTestId('search-hole').evaluateAll((rows) => rows.map((row) => [...row.querySelectorAll('input')].map((input) => input.value)))

  // Installs a paused clock after the page loaded, so a write's wait is driven by `runFor`.
  async function openPausedSearch(page: Page) {
    await page.clock.install()
    await openPage(page)
    await page.clock.pauseAt(Date.now() + 60_000)
    await openSearch(page)
  }

  async function addRow(page: Page, index: number, [name, values, start]: string[]) {
    await byId(page, 'search-add-hole').click()
    await byId(page, 'search-hole-name').nth(index).fill(name)
    await byId(page, 'search-hole-values').nth(index).fill(values)
    await byId(page, 'search-hole-start').nth(index).fill(start)
  }

  async function storeRows(page: Page, rows: string[][], body: string) {
    await openPage(page)
    await openSearch(page)
    for (const [index, row] of rows.entries()) await addRow(page, index, row)
    await byId(page, 'search-body').fill(body)
    await expect.poll(async () => (await storedText(page))?.endsWith(body)).toBe(true)
  }

  // Selects another build and returns its editor text once the editor shows it.
  async function selectOtherBuild(page: Page): Promise<string> {
    await select(page).selectOption({ label: OTHER_BUILD.name })
    await page.waitForFunction((previous) => (document.querySelector('[data-testid="build-order-text"]') as HTMLTextAreaElement).value !== previous, DEFAULT_TEXT)
    return textarea(page).inputValue()
  }

  async function reloadToSearch(page: Page) {
    await page.reload()
    await openPage(page)
    await openSearch(page)
  }

  test('two hole rows with a start, the template body and a changed budget come back after a reload', async ({ page }) => {
    await openPage(page)
    await openSearch(page)
    await fillTemplate(page, '77')
    await byId(page, 'search-hole-start').nth(0).fill('8')
    await byId(page, 'search-hole-start').nth(1).fill('2')
    await expect.poll(async () => (await storedText(page))?.endsWith(TEMPLATE_BODY)).toBe(true)

    await page.reload()
    await openPage(page)
    await openSearch(page)
    expect(await holeRows(page)).toEqual([
      ['V', HOLE_VALUES[0], '8'],
      ['W', HOLE_VALUES[1], '2'],
    ])
    await expect(byId(page, 'search-body')).toHaveValue(TEMPLATE_BODY)
    await expect(byId(page, 'search-budget')).toHaveValue('77')
    await expect(byId(page, 'search-duration').locator('input')).toHaveValue(TEMPLATE_DURATION.text)
  })

  test('a second change inside the wait restarts it, and the stored text holds the last body', async ({ page }) => {
    await openPausedSearch(page)
    await byId(page, 'search-body').fill('first body')
    await page.clock.runFor(STORED_PAST - 200)
    await byId(page, 'search-body').fill('second body')
    await page.clock.runFor(STORED_PAST - 200)
    expect(await storedText(page)).toBeNull()
    await page.clock.runFor(250)
    const text = await storedText(page)
    expect(text?.endsWith('second body')).toBe(true)
    expect(text).not.toContain('first body')
    const record = await storedEntries(page, SEARCH_TEMPLATE_STORAGE_KEY)
    expect(record.version).toBe(1)
    expect(new Date(record.savedAt).toISOString()).toBe(record.savedAt)
  })

  test('opening Search and changing nothing stores nothing', async ({ page }) => {
    await openPausedSearch(page)
    await expect(byId(page, 'search-body')).toHaveValue(DEFAULT_TEXT)
    await expect(byId(page, 'search-duration').locator('input')).not.toHaveValue('')
    await page.clock.runFor(STORED_PAST * 4)
    expect(await storedEntries(page, SEARCH_TEMPLATE_STORAGE_KEY)).toBeNull()
  })

  test('after opening Search with no edits, a reload with another build selected seeds the body from that build', async ({ page }) => {
    await openPausedSearch(page)
    await page.clock.runFor(STORED_PAST * 4)
    await page.clock.resume()
    await page.reload()
    await openPage(page)
    const otherText = await selectOtherBuild(page)
    await openSearch(page)
    await expect(byId(page, 'search-body')).toHaveValue(otherText)
  })

  test('a stored value that is not a template record leaves the panel seeded from the editor with no error', async ({ page }) => {
    await page.addInitScript((key) => window.localStorage.setItem(key, '{nope'), SEARCH_TEMPLATE_STORAGE_KEY)
    await openPage(page)
    await openSearch(page)
    await expect(byId(page, 'search-body')).toHaveValue(DEFAULT_TEXT)
    await expect(byId(page, 'search-issues')).toHaveCount(0)
  })

  test('a half-filled row and a cleared budget come back as #search lines in the body, a duplicate name as one row, an empty row not at all', async ({ page }) => {
    await storeRows(page, [['V', '', ''], ['A', '1..3', ''], ['A', '4..6', '5'], ['', '', '']], 'start')
    await byId(page, 'search-budget').fill('')
    await expect.poll(async () => (await storedText(page))?.includes('#search budget\n')).toBe(true)

    await reloadToSearch(page)
    expect(await holeRows(page)).toEqual([['A', '4..6', '5']])
    await expect(byId(page, 'search-body')).toHaveValue('#search hole V\n#search budget\nstart')
    await expect(byId(page, 'search-budget')).toHaveValue('1500')
    await expect(byId(page, 'search-issues')).toHaveCount(0)

    await byId(page, 'search-run').click()
    await expect(byId(page, 'search-issue').filter({ hasText: /^line 1:/ })).toHaveCount(1)
    await expect(byId(page, 'search-issue').filter({ hasText: /^line 2:/ })).toHaveCount(1)
  })

  test('a row with values but no name, and a name holding a space, come back split at the first word, and one value word comes back as a body line', async ({ page }) => {
    await storeRows(page, [['', '4..24 step 2', ''], ['', '5..10', ''], ['B C', '1..3', '']], 'start')

    await reloadToSearch(page)
    expect(await holeRows(page)).toEqual([
      ['4..24', 'step 2', ''],
      ['B', 'C 1..3', ''],
    ])
    await expect(byId(page, 'search-body')).toHaveValue('#search hole 5..10\nstart')
    await expect(byId(page, 'search-issues')).toHaveCount(0)
  })

  test('Copy build into the template is stored and comes back after a reload', async ({ page }) => {
    answerDialogs(page, true)
    await openPage(page)
    await openSearch(page)
    await byId(page, 'search-body').fill('custom body')
    await expect.poll(async () => (await storedText(page))?.endsWith('custom body')).toBe(true)
    await byId(page, 'search-copy-build').click()
    await expect(byId(page, 'search-body')).toHaveValue(DEFAULT_TEXT)
    await expect.poll(async () => (await storedText(page))?.endsWith(DEFAULT_TEXT)).toBe(true)

    await page.reload()
    await openPage(page)
    await selectOtherBuild(page)
    await openSearch(page)
    await expect(byId(page, 'search-body')).toHaveValue(DEFAULT_TEXT)
  })

  test('a browser whose localStorage throws still opens Search seeded from the editor, and typing raises no error', async ({ page }) => {
    await page.addInitScript(() =>
      Object.defineProperty(window, 'localStorage', {
        get() {
          throw new Error('blocked')
        },
      }),
    )
    await page.clock.install()
    await openPage(page)
    await page.clock.pauseAt(Date.now() + 60_000)
    await openSearch(page)
    await expect(byId(page, 'search-body')).toHaveValue(DEFAULT_TEXT)
    await byId(page, 'search-body').fill('typed body')
    // An exception thrown by the page's timer callback is rethrown by runFor.
    const timerError = await page.clock.runFor(STORED_PAST + 100).then(() => null, (error: Error) => error.message)
    await expect(byId(page, 'search-body')).toHaveValue('typed body')
    await expect(byId(page, 'search-issues')).toHaveCount(0)
    expect(timerError).toBeNull()
  })
})
