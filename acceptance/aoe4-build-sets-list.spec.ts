import { expect, type APIRequestContext } from '@playwright/test'
import { BUILD_SETS_PATH, buildOrderFrom, createNamedFixture, createSetAs, gatedTest, saveBody, WARM_UP_TIMEOUT_MS } from './helpers'
import { expectValid } from './openapi-schemas'

const test = gatedTest('build-sets-list')
test.describe.configure({ timeout: 120_000 })

const ABBASID_TEXT = ['civ: abbasid', 'start -> sheep', '@0:00 build house-of-wisdom from sheep'].join('\n')
const SECRET_FIELDS = ['secretHash', 'editSecret', 'revision', 'dataPatch']

async function listed(request: APIRequestContext, params: Record<string, string>) {
  const response = await request.get(BUILD_SETS_PATH, { params, timeout: WARM_UP_TIMEOUT_MS })
  const text = await response.text()
  expect(response.status(), text).toBe(200)
  expect(response.headers()['cache-control']).toBe('no-store')
  for (const field of SECRET_FIELDS) expect(text).not.toContain(field)
  const body = JSON.parse(text)
  expectValid('BuildSetListResponse', body)
  return body as { sets: { id: string; name: string; members: { id: string; name: string | null; civ: string | null }[]; civs: string[] }[] }
}

test('a set created through POST is listed by its name and by a member civ, with its member names and civs', async ({ request, client }) => {
  const english = await createNamedFixture(request, saveBody(`English ${client}`), client)
  const abbasidName = `Abbasid ${client}`
  const abbasid = await createNamedFixture(request, { ...saveBody(abbasidName), buildOrder: { ...buildOrderFrom(ABBASID_TEXT), name: abbasidName } }, client)
  const setName = `Listed set ${client}`
  const set = await createSetAs(request, [abbasid.id, english.id], client, setName)

  const byName = await listed(request, { q: setName.toUpperCase() })
  expect(byName.sets).toEqual([{
    id: set.id,
    name: setName,
    members: [{ id: abbasid.id, name: abbasidName, civ: 'abbasid' }, { id: english.id, name: `English ${client}`, civ: 'english' }],
    civs: ['english', 'abbasid'],
    updatedAt: set.updatedAt,
  }])

  expect((await listed(request, { q: client, civ: 'abbasid' })).sets.map((found) => found.id)).toEqual([set.id])
  expect((await listed(request, { q: `${setName} matches nothing` })).sets).toEqual([])
})
