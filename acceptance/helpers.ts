import { randomUUID } from 'crypto'
import { readFileSync, writeFileSync } from 'fs'
import { join } from 'path'
import { test as base, expect, type APIRequestContext, type Locator, type Page, type Request, type Response, type Route } from '@playwright/test'
import { RESULT_CHART_IDS } from '../components/apps/aoe4-build-order/chart-layout'
import { memberLabel, type RunPosition } from '../components/apps/aoe4-build-order/chart-rows'
import { AUTO_RUN_DEBOUNCE_MS, type AutoRunStatus } from '../components/apps/aoe4-build-order/auto-run'
import { FINITE_GATHER_NODES, type BreakdownReason, type BuildOrder, type SimulationResult, type StepWaitDetail, type StepWaitEntry } from '../lib/aoe4-build-order/model'
import { buildOrderCatalog, type BuildOrderCatalog } from '../lib/aoe4-build-order/schema'
import { textToBuildOrder } from '../lib/aoe4-build-order/text-to-build'

export const FIELDS = [
  'attack-regs',
  'attack-elts',
  'attack-ldrs',
  'defend-regs',
  'defend-elts',
  'defend-ldrs',
] as const

export type Armies = Record<typeof FIELDS[number], string>

export const DEFAULT_ARMIES: Armies = {
  'attack-regs': '3',
  'attack-elts': '1',
  'attack-ldrs': '1',
  'defend-regs': '3',
  'defend-elts': '1',
  'defend-ldrs': '1',
}

export async function fillArmies(page: Page, armies: Armies) {
  for (const field of FIELDS) {
    await page.locator(`select[name="${field}"]`).selectOption(armies[field])
  }
}

export type FightBody = Partial<Record<typeof FIELDS[number], unknown>> & Record<string, unknown>

export function armies(attack: [number, number, number], defend: [number, number, number]): Armies {
  const [ar, ae, al] = attack.map(String)
  const [dr, de, dl] = defend.map(String)
  return {
    'attack-regs': ar,
    'attack-elts': ae,
    'attack-ldrs': al,
    'defend-regs': dr,
    'defend-elts': de,
    'defend-ldrs': dl,
  }
}

export function postFight(request: APIRequestContext, body: Armies | FightBody, timeout?: number) {
  return request.post('/api/fight', { data: body, timeout })
}

// next dev compiles a route on its first request, which can take longer than a simulation.
export const WARM_UP_TIMEOUT_MS = 60_000

export type Reason = BreakdownReason
export type Timing = {
  step: number
  source: number
  copy: number
  status: 'completed' | 'in-progress' | 'waiting' | 'not-reached' | 'skipped'
  armedAt: number | null
  startedAt: number | null
  skippedAt: number | null
  waitSeconds: number
  waitingOn: Reason | 'trigger' | 'earlier-step' | null
  waitBreakdown: Partial<Record<Reason, number>>
  waitingFor: StepWaitDetail | null
  waitDetails: StepWaitEntry[]
}

export const SIMULATE_PATH = '/api/aoe4-build-order/simulate'

// An `inputs.nodeAmounts` that keeps every finite node from running out.
export const INFINITE_NODES = Object.fromEntries(FINITE_GATHER_NODES.map((node) => [node, null]))

export function postSimulate(request: APIRequestContext, body: unknown, timeout = 10_000) {
  return request.post(SIMULATE_PATH, { data: body, timeout })
}

export async function simulateOk<T>(request: APIRequestContext, buildOrder: unknown, durationSeconds: number, timeout?: number): Promise<T> {
  const response = await postSimulate(request, { buildOrder, inputs: { durationSeconds } }, timeout)
  expect(response.status(), await response.text()).toBe(200)
  return response.json()
}

export function patchNamedBuild(request: APIRequestContext, id: string, data: unknown, client: string, headers: Record<string, string>, timeout = 10_000) {
  return request.patch(namedBuildUrl(id), { data, headers: { 'Content-Type': 'application/json', ...headers, 'x-forwarded-for': client }, timeout })
}

// Playwright JSON-encodes a string `data`, so a raw body (a bare JSON value, malformed JSON) goes as a Buffer.
export function postSimulateRaw(request: APIRequestContext, raw: string, timeout = 10_000) {
  return request.post(SIMULATE_PATH, {
    data: Buffer.from(raw),
    headers: { 'Content-Type': 'application/json' },
    timeout,
  })
}

let catalog: BuildOrderCatalog | undefined

// The game data is required on first call so specs that never convert paste (the WOTR ones) do not load it.
export function buildOrderFrom(text: string): BuildOrder {
  catalog ??= buildOrderCatalog((require('../lib/aoe4-build-order/data') as typeof import('../lib/aoe4-build-order/data')).loadGameData('english'))
  const converted = textToBuildOrder(text, catalog)
  if (converted.ok === false) throw new Error(converted.issues.map((found) => found.message).join('\n'))
  return converted.order
}

export const RESOURCE_CHARTS = ['chart-gather-rates', 'chart-gathered-resources', 'chart-floating-resources'] as const
export const CHART_IDS = RESULT_CHART_IDS

// A click on Fight! before React hydrates submits the form natively and reloads the page. React DOM sets a
// `__reactProps$` property on the form element once it attaches onSubmit; the server HTML has none.
export async function openCombatSimulator(page: Page) {
  await page.goto('/apps/combat-simulator')
  await page.waitForFunction(() => {
    const form = document.getElementById('fight-form')
    return form !== null && Object.getOwnPropertyNames(form).some((name) => name.startsWith('__reactProps$'))
  })
}

// Clicks Fight! and waits for the 200 response from /api/fight.
export async function submitFight(page: Page) {
  const fightResponse = page.waitForResponse((r) => r.url().endsWith('/api/fight') && r.request().method() === 'POST')
  await page.getByRole('button', { name: 'Fight!' }).click()
  expect((await fightResponse).status()).toBe(200)
}

// The point at `fraction` of a chart's plot width, halfway down, in page coordinates.
export async function plotPoint(page: Page, chartTestId: string, fraction: number) {
  const chart = page.getByTestId(chartTestId)
  await chart.scrollIntoViewIfNeeded()
  return chart.locator('.recharts-cartesian-grid').evaluate((el, at) => {
    const r = el.getBoundingClientRect()
    return { x: r.left + r.width * at, y: r.top + r.height / 2 }
  }, fraction)
}

export interface Layout {
  x: number
  y: number
  width: number
  height: number
  d: string | null
  text: string
}

// Rect, path `d` and text of every element matching each selector under `root`, all read in one evaluate so a
// comparison between them cannot span a smooth scroll or chart redraw. Compare values from one call only.
export function readLayout<K extends string>(root: Locator, selectors: Record<K, string>): Promise<Record<K, Layout[]>> {
  return root.evaluate<Record<string, Layout[]>, Record<string, string>>(
    (el, found: Record<string, string>) =>
      Object.fromEntries(
        Object.entries(found).map(([name, selector]) => [
          name,
          [...el.querySelectorAll(selector)].map((target) => {
            const { x, y, width, height } = target.getBoundingClientRect()
            return { x, y, width, height, d: target.getAttribute('d'), text: target.textContent ?? '' }
          }),
        ]),
      ),
    selectors,
  ) as Promise<Record<K, Layout[]>>
}

// The end y of each series' path in a chart, in the order of `keys`; NaN for a series with no path.
export async function lineEndYs(page: Page, chartTestId: string, keys: string[]): Promise<number[]> {
  const found = await readLayout(page.getByTestId(chartTestId), Object.fromEntries(keys.map((key) => [key, `path[data-series="${key}"]`])))
  return keys.map((key) => Number(found[key][0]?.d?.match(/-?[\d.]+/g)?.at(-1)))
}

export const AOE4_PAGE = '/apps/aoe4-build-order'

export async function openPage(page: Page) {
  await page.goto(AOE4_PAGE)
  await page.waitForLoadState('networkidle')
  await expect(page.getByTestId('auto-run-status')).toHaveAttribute('data-status', 'current')
}

export async function openSavedBuild(page: Page, id: string) {
  await page.goto(`${AOE4_PAGE}?b=${id}`)
  await expect(page.getByTestId('auto-run-status')).toHaveAttribute('data-status', 'current')
}

export async function openBuildSetLink(page: Page, setId: string) {
  await page.goto(`${AOE4_PAGE}?s=${setId}`)
  await expect(page.getByTestId('auto-run-status')).toHaveAttribute('data-status', 'current')
}

export const memberPicker = (page: Page) => page.getByTestId('set-member-picker')

export const memberOption = (page: Page, position: number) => memberPicker(page).locator(`option[data-position="${position}"]`)

export const switchToMember = (page: Page, position: number) => memberPicker(page).selectOption(String(position))

export const activeMemberPosition = async (page: Page): Promise<number> => Number(await memberPicker(page).inputValue())

// The labels the picker's options read for members named in position order; null is a member that did not load.
export const memberLabels = (names: readonly (string | null)[]): string[] => names.map((name, i) => memberLabel((i + 1) as RunPosition, name))

// Call just before reloading or leaving an edited page: Playwright dismisses an unhandled dialog, which cancels the unload.
export function acceptBeforeUnload(page: Page): void {
  page.once('dialog', async (dialog) => {
    if (dialog.type() !== 'beforeunload') throw new Error(`Expected a beforeunload dialog, got ${dialog.type()}: ${dialog.message()}`)
    await dialog.accept()
  })
}

export const MIN_SUPPORTED_VIEWPORT = { width: 1200, height: 800 }
export const SPLIT_VIEWPORT = { width: 1280, height: 800 }
export const WIDE_VIEWPORT = { width: 1800, height: 900 }

export const legendOutsideHelp = (page: Page) => page.locator('[data-testid="step-kind-legend"]:not([data-testid="help-modal"] *)')

export async function openHelp(page: Page) {
  await page.getByTestId('help-open').click()
  await expect(page.getByTestId('help-modal')).toBeVisible()
}

export async function showView(page: Page, view: 'text' | 'table' | 'search') {
  await page.getByTestId(`editor-view-${view}`).click()
}

export function isSimulatePost(r: Request): boolean {
  return r.url().endsWith(SIMULATE_PATH) && r.method() === 'POST'
}

export const bodyDuration = (r: Request): unknown => r.postDataJSON()?.inputs?.durationSeconds

// Holds every matching request until the returned function runs; later matching requests then pass at once.
// Other requests on the path, and held ones once released, go to any route registered earlier.
export async function holdRequests(page: Page, path: string, method: string, matches: (request: Request) => boolean = () => true): Promise<() => void> {
  let release = () => {}
  const gate = new Promise<void>((resolve) => (release = resolve))
  await page.route(`**${path}`, async (route) => {
    const request = route.request()
    if (request.method() !== method || !matches(request)) return route.fallback()
    await gate
    await route.fallback().catch(() => {})
  })
  return release
}

export function holdNextSimulate(page: Page, durationSeconds?: number): Promise<() => void> {
  return holdRequests(page, SIMULATE_PATH, 'POST', durationSeconds === undefined ? undefined : (r) => bodyDuration(r) === durationSeconds)
}

// Registers the wait for the simulate response before `action`, so a response that lands during it is not missed.
export async function waitForRun(page: Page, action?: () => Promise<unknown>, status: AutoRunStatus = 'current'): Promise<Response> {
  const response = page.waitForResponse((r) => isSimulatePost(r.request()))
  await action?.()
  const done = await response
  await expect(page.getByTestId('auto-run-status')).toHaveAttribute('data-status', status)
  return done
}

export async function expectNoRun(page: Page, action?: () => Promise<unknown>): Promise<void> {
  const posted: string[] = []
  const onRequest = (r: Request) => {
    if (isSimulatePost(r)) posted.push(r.url())
  }
  page.on('request', onRequest)
  try {
    await action?.()
    await page.waitForTimeout(AUTO_RUN_DEBOUNCE_MS + 500)
  } finally {
    page.off('request', onRequest)
  }
  expect(posted).toEqual([])
}

// Sets the duration the way typing would, without Playwright scrolling the field into view first.
export async function setDurationInPlace(page: Page, value: string): Promise<void> {
  await page.getByTestId('duration-seconds').evaluate((el, next) => {
    const input = el as HTMLInputElement
    Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')!.set!.call(input, next)
    input.dispatchEvent(new Event('input', { bubbles: true }))
  }, value)
}

export async function scrollInstantly(page: Page, top: number): Promise<number> {
  return page.evaluate((y) => {
    window.scrollTo({ top: y, behavior: 'instant' })
    return window.scrollY
  }, top)
}

export async function expectInvalidNoRun(page: Page): Promise<void> {
  await expect(page.getByTestId('auto-run-status')).toHaveAttribute('data-status', 'invalid')
  await expectNoRun(page)
}

export const TWO_UNKNOWN_IDS = ['start -> sheep', 'produce knigt from stable', 'produce spearmn from barracks'].join('\n')

// Types TWO_UNKNOWN_IDS into the editor and expects its two issues, on lines 2 and 3, and no run.
export async function fillTwoUnknownIds(page: Page): Promise<void> {
  await page.getByTestId('build-order-text').fill(TWO_UNKNOWN_IDS)
  await expectInvalidNoRun(page)
  const issues = page.getByTestId('build-order-issue')
  await expect(issues).toHaveCount(2)
  await expect(issues.nth(0)).toHaveAttribute('data-line', '2')
  await expect(issues.nth(1)).toHaveAttribute('data-line', '3')
}

export const INVALID_PASTE = ['start -> sheep', 'at 8 vils fly capital-town-center'].join('\n')

// The one issue INVALID_PASTE (`at 8 vils fly ...` on line 2) must produce, and no server error list.
export async function expectFlySyntaxIssue(page: Page): Promise<void> {
  const issue = page.getByTestId('build-order-issue')
  await expect(issue).toHaveCount(1)
  await expect(issue).toHaveAttribute('data-line', '2')
  await expect(issue).toHaveAttribute('data-code', 'syntax')
  await expect(issue).toContainText('fly')
  await expect(page.getByTestId('simulation-error')).toHaveCount(0)
}

const COMPARE_ROW_KEYS = ['military-600', 'military-900', 'military-1200', 'age-2', 'age-3', 'age-4', 'pop-cap']

// Compare rows with a number in at least one of the runs, in table order.
export function expectedCompareKeys(runs: readonly SimulationResult[]): string[] {
  const present = (result: SimulationResult, key: string): boolean => {
    if (key === 'pop-cap') return result.populationCapReachedAt !== null
    if (key.startsWith('age-')) return result.ages.some((a) => `age-${a.age}` === key)
    return result.times.includes(Number(key.slice('military-'.length)))
  }
  return COMPARE_ROW_KEYS.filter((key) => runs.some((run) => present(run, key)))
}

export const hexToRgb = (hex: string) => `rgb(${[1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16)).join(', ')})`

export const BUILDS_PATH = '/api/aoe4-build-order/builds'
export const buildPath = (id: string) => `${BUILDS_PATH}/${id}`

export const uniqueClient = (spec: string) => `${spec}-${randomUUID()}`

export interface Gate {
  opened: Promise<void>
  open: () => void
}

// `gate` is released in fixture teardown, so a route handler that waits on it never outlives the test.
export const gatedTest = (prefix: string) =>
  base.extend<{ client: string; gate: Gate }>({
    client: async ({}, use) => {
      await use(uniqueClient(prefix))
    },
    extraHTTPHeaders: async ({ client }, use) => {
      await use({ 'x-forwarded-for': client })
    },
    gate: async ({ page: _page }, use) => {
      let open!: () => void
      const opened = new Promise<void>((resolve) => {
        open = resolve
      })
      await use({ opened, open })
      open()
    },
  })

export function postBuild(request: APIRequestContext, body: unknown, client: string, timeout = 10_000) {
  return request.post(BUILDS_PATH, { data: body, headers: { 'x-forwarded-for': client }, timeout })
}

export const NAMED_BUILDS_PATH = '/api/aoe4-build-order/named-builds'
const SAVE_START = { villagers: { sheep: 6 }, rally: 'sheep' }
const SAVE_STEPS = [{ action: 'produce', producer: 'capital-town-center', unit: 'villager', count: 2 }]
export const saveBody = (name: string) => ({ buildOrder: { civ: 'english', name, start: SAVE_START, steps: SAVE_STEPS }, durationSeconds: 300 })

export const namedBuildUrl = (id: string) => `${NAMED_BUILDS_PATH}/${id}`
export const isNamedPath = (url: URL) => url.pathname === NAMED_BUILDS_PATH || url.pathname.startsWith(`${NAMED_BUILDS_PATH}/`)
export const isNamedPost = (r: Request) => new URL(r.url()).pathname === NAMED_BUILDS_PATH && r.method() === 'POST'
export const isNamedPut = (r: Request) => new URL(r.url()).pathname.startsWith(`${NAMED_BUILDS_PATH}/`) && r.method() === 'PUT'

export const blockStorageWrites = (page: Page) =>
  page.addInitScript(() => {
    Storage.prototype.setItem = () => {
      throw new DOMException('blocked', 'QuotaExceededError')
    }
  })

export interface Created {
  id: string
  path: string
  editSecret: string
  revision: number
  updatedAt: string
}

export const copyButton = (page: Page) => page.getByTestId('save-build-copy')
export const copyForm = (page: Page) => page.getByTestId('save-copy-form')
export const copyName = (page: Page) => page.getByTestId('save-copy-name')
export const copySubmit = (page: Page) => page.getByTestId('save-copy-submit')

export async function submitCopy(page: Page, name?: string) {
  await copyButton(page).click()
  await expect(copyForm(page)).toBeVisible()
  if (name !== undefined) await copyName(page).fill(name)
  await copySubmit(page).click()
}

export async function saveCopy(page: Page, name?: string): Promise<{ request: Request; created: Created }> {
  const responded = page.waitForResponse((r) => isNamedPost(r.request()))
  await submitCopy(page, name)
  const response = await responded
  expect(response.status(), await response.text()).toBe(201)
  return { request: response.request(), created: (await response.json()) as Created }
}

export const EDITED_COPY_TEXT = ['start -> sheep', 'produce knight from stable'].join('\n')

// Opens the page, saves a copy, then edits the text so the run settles and Save a new version is enabled.
export async function editedCopy(page: Page, name = 'My copy', text = EDITED_COPY_TEXT): Promise<Created> {
  await openPage(page)
  const { created } = await saveCopy(page, name)
  await expect(page.getByTestId('saved-build-link')).toBeVisible()
  await waitForRun(page, () => page.getByTestId('build-order-text').fill(text))
  await expect(page.getByTestId('save-build')).toBeEnabled()
  return created
}

// Init scripts that make the clipboard refuse a write: a rejecting `writeText` and no clipboard at all.
export const REFUSED_CLIPBOARDS = [
  {
    name: 'a rejecting writeText',
    script: () => {
      Object.defineProperty(navigator, 'clipboard', { value: { writeText: () => Promise.reject(new Error('denied')) }, configurable: true })
    },
  },
  {
    name: 'a missing clipboard',
    script: () => {
      Object.defineProperty(navigator, 'clipboard', { value: undefined, configurable: true })
    },
  },
]

export async function stubNamed(page: Page, method: string, respond: (route: Route) => Promise<void>): Promise<() => Promise<void>> {
  const handler = (route: Route) => (route.request().method() === method ? respond(route) : route.fallback())
  await page.route(isNamedPath, handler)
  return () => page.unroute(isNamedPath, handler)
}

export const reply =
  (code: number, body: unknown = { error: 'stubbed' }, headers: Record<string, string> = {}) =>
  (route: Route) =>
    route.fulfill({ status: code, contentType: 'application/json', headers, body: JSON.stringify(body) })

export function postNamedBuild(request: APIRequestContext, body: unknown, client: string, timeout = 10_000) {
  return request.post(NAMED_BUILDS_PATH, { data: body, headers: { 'x-forwarded-for': client }, timeout })
}

// `data` may be a Buffer, sent as is, for a raw body.
export function putNamedBuild(request: APIRequestContext, id: string, data: unknown, client: string, headers: Record<string, string>, timeout = 10_000) {
  return request.put(namedBuildUrl(id), { data, headers: { 'Content-Type': 'application/json', ...headers, 'x-forwarded-for': client }, timeout })
}

export const BUILD_SETS_PATH = '/api/aoe4-build-order/build-sets'
export const buildSetUrl = (id: string) => `${BUILD_SETS_PATH}/${id}`

// The client comes from the request context, such as gatedTest's x-forwarded-for. `data` may be a Buffer, sent as is.
export function postBuildSet(request: APIRequestContext, data: unknown, timeout = 10_000, headers: Record<string, string> = {}) {
  return request.post(BUILD_SETS_PATH, { data, headers: { ...headers, 'Content-Type': 'application/json' }, timeout })
}

export function putBuildSet(request: APIRequestContext, id: string, data: unknown, headers: Record<string, string>, timeout = 10_000) {
  return request.put(buildSetUrl(id), { data, headers: { ...headers, 'Content-Type': 'application/json' }, timeout })
}

export const FIXTURE_SET_NAME = 'Fixture set'

// A save request body whose duration and villager count set its run apart from another member's.
export function setMemberBody(name: string, durationSeconds: number, villagers: number) {
  const body = saveBody(name)
  return { durationSeconds, buildOrder: { ...body.buildOrder, steps: [{ ...body.buildOrder.steps[0], count: villagers }] } }
}

export interface SetFixture {
  setId: string
  memberIds: string[]
  editSecret: string
}

// Each fixture write spends `client`'s save rate budget.
export async function createNamedFixture(request: APIRequestContext, body: unknown, client: string): Promise<Created> {
  const response = await postNamedBuild(request, body, client, WARM_UP_TIMEOUT_MS)
  expect(response.status(), await response.text()).toBe(201)
  return (await response.json()) as Created
}

export async function createSetAs(request: APIRequestContext, members: readonly string[], client: string, name = FIXTURE_SET_NAME): Promise<Created> {
  const response = await postBuildSet(request, { name, members }, WARM_UP_TIMEOUT_MS, { 'x-forwarded-for': client })
  expect(response.status(), await response.text()).toBe(201)
  return (await response.json()) as Created
}

// One named build per element of `builds` (save request bodies, as `saveBody` builds them), then one set over them
// named FIXTURE_SET_NAME.
export async function createSetFixture(request: APIRequestContext, builds: readonly unknown[], client = uniqueClient('set-fixture')): Promise<SetFixture> {
  const memberIds: string[] = []
  for (const body of builds) memberIds.push((await createNamedFixture(request, body, client)).id)
  const created = await createSetAs(request, memberIds, client)
  return { setId: created.id, memberIds, editSecret: created.editSecret }
}

// Playwright JSON-encodes a string `data`, so a raw body (a bare JSON value, an oversized body) goes as a Buffer.
export function postBuildRaw(request: APIRequestContext, raw: string, client: string, timeout = 10_000) {
  return request.post(BUILDS_PATH, {
    data: Buffer.from(raw),
    headers: { 'Content-Type': 'application/json', 'x-forwarded-for': client },
    timeout,
  })
}

const STORE_DIR = join(__dirname, '..', 'test-results', 'builds-local', 'development')

export type StoredKind = 'builds' | 'named-builds' | 'build-sets'

// Rewrites a stored record as an older deployment left it; `undefined` removes the field.
export function setStoredPatch(kind: StoredKind, id: string, dataPatch: string | undefined) {
  const file = join(STORE_DIR, kind, `${id}.json`)
  const record = JSON.parse(readFileSync(file, 'utf8'))
  if (dataPatch === undefined) delete record.dataPatch
  else record.dataPatch = dataPatch
  writeFileSync(file, JSON.stringify(record))
}
