import { expect, type APIRequestContext } from '@playwright/test'
import { BUILD_SETS_PATH, createNamedFixture, createSetAs, gatedTest, saveBody, WARM_UP_TIMEOUT_MS } from './helpers'
import { BUILD_SET_LIST_PAGE_SIZE } from '../lib/aoe4-build-order/build-set-list'

const test = gatedTest('build-sets-list-paging')
test.describe.configure({ timeout: 180_000 })

interface Page {
  sets: { id: string; name: string; updatedAt: string }[]
  nextCursor: string | null
  truncated: boolean
}

async function listed(request: APIRequestContext, params: Record<string, string>): Promise<Page> {
  const response = await request.get(BUILD_SETS_PATH, { params, timeout: WARM_UP_TIMEOUT_MS })
  const text = await response.text()
  expect(response.status(), text).toBe(200)
  return JSON.parse(text) as Page
}

test('paging by cursor over a filtered list visits every matching set once, in updatedAt-descending then id-ascending order', async ({ request, client }) => {
  const member = await createNamedFixture(request, saveBody(`Paging member ${client}`), client)
  const total = BUILD_SET_LIST_PAGE_SIZE + 1
  const created: string[] = []
  for (let index = 0; index < total; index += 1) created.push((await createSetAs(request, [member.id], client, `Paged ${client} ${index}`)).id)
  // Newer sets the filter drops, so an offset or next-page check that counts unfiltered sets is wrong here.
  const decoyMember = await createNamedFixture(request, saveBody('Decoy member'), client)
  for (let index = 0; index < 2; index += 1) await createSetAs(request, [decoyMember.id], client, `Decoy ${index}`)

  const first = await listed(request, { q: client })
  expect(first.sets).toHaveLength(BUILD_SET_LIST_PAGE_SIZE)
  expect(first.nextCursor).toBe(String(BUILD_SET_LIST_PAGE_SIZE))

  const second = await listed(request, { q: client, cursor: first.nextCursor! })
  expect(second.sets).toHaveLength(1)
  expect(second.nextCursor).toBeNull()

  const seen = [...first.sets, ...second.sets]
  expect(seen.map((found) => found.id).sort()).toEqual([...created].sort())
  for (let index = 1; index < seen.length; index += 1) {
    const [before, after] = [seen[index - 1], seen[index]]
    const ordered = before.updatedAt > after.updatedAt || (before.updatedAt === after.updatedAt && before.id < after.id)
    expect(ordered, `${before.id} before ${after.id}`).toBe(true)
  }

  const past = await listed(request, { q: client, cursor: String(total) })
  expect(past.sets).toEqual([])
  expect(past.nextCursor).toBeNull()
})

test('q matches a member name separately from the set name, and a q of only spaces filters nothing', async ({ request, client }) => {
  const memberName = `Zebra member ${client}`
  const member = await createNamedFixture(request, saveBody(memberName), client)
  const set = await createSetAs(request, [member.id], client, `Plain ${client}`)

  expect((await listed(request, { q: memberName.toLowerCase() })).sets.map((found) => found.id)).toEqual([set.id])

  expect((await listed(request, {})).sets.map((found) => found.id)).toContain(set.id)
  expect((await listed(request, { q: '   ' })).sets.map((found) => found.id)).toContain(set.id)
})

test('PUT on the collection is 405 with Allow: GET, POST', async ({ request }) => {
  const response = await request.put(BUILD_SETS_PATH, { data: {}, timeout: WARM_UP_TIMEOUT_MS })
  expect(response.status()).toBe(405)
  expect(response.headers().allow).toBe('GET, POST')
})
