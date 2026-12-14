import { readFileSync, writeFileSync } from 'fs'
import { join } from 'path'
import { expect } from '@playwright/test'
import { buildPath, buildSetUrl, gatedTest, namedBuildUrl, patchNamedBuild, postBuild, postBuildSet, postNamedBuild, putBuildSet, putNamedBuild, saveBody } from './helpers'
import snapshot from '../data/aoe4-build-order/aoe4world/english.json'

const test = gatedTest('record-data-patch')

const WARM_UP_TIMEOUT_MS = 60_000
const STORE_DIR = join(__dirname, '..', 'test-results', 'builds-local', 'development')
const OLDER_PATCH = '1.0.0'
const A = 'AAAAAAAAAAAAAAAAAAAAAA'
const B = 'BBBBBBBBBBBBBBBBBBBBBB'

test.describe.configure({ timeout: 90_000 })

const storedPath = (kind: 'named-builds' | 'build-sets', id: string) => join(STORE_DIR, kind, `${id}.json`)

// Rewrites a stored record as an older deployment left it; `undefined` removes the field.
function setStoredPatch(kind: 'named-builds' | 'build-sets', id: string, dataPatch: string | undefined) {
  const record = JSON.parse(readFileSync(storedPath(kind, id), 'utf8'))
  if (dataPatch === undefined) delete record.dataPatch
  else record.dataPatch = dataPatch
  writeFileSync(storedPath(kind, id), JSON.stringify(record))
}

const owner = (editSecret: string, revision: number) => ({ Authorization: `Bearer ${editSecret}`, 'If-Match': `"${revision}"` })

test.beforeAll(async ({ request }) => {
  await postBuild(request, saveBody('warm'), 'record-data-patch-warm-up', WARM_UP_TIMEOUT_MS)
  await postNamedBuild(request, saveBody('warm'), 'record-data-patch-warm-up', WARM_UP_TIMEOUT_MS)
  await postBuildSet(request, { name: 'warm', members: [A] }, WARM_UP_TIMEOUT_MS)
})

test.describe('saved build', () => {
  test('a dataPatch in the request body is ignored: the save gets the same id as without it and GET returns the server patch', async ({ request, client }) => {
    const body = saveBody('Patch ignored')
    const plain = await (await postBuild(request, body, client)).json()
    const forged = await postBuild(request, { ...body, dataPatch: OLDER_PATCH }, client)
    expect(forged.status(), await forged.text()).toBe(200)

    const read = await (await request.get(buildPath(plain.id), { timeout: 10_000 })).json()
    expect(OLDER_PATCH).not.toBe(snapshot.source.patch)
    expect(read.dataPatch).toBe(snapshot.source.patch)
  })
})

test.describe('named build', () => {
  test('rename keeps an older stored patch, an update stamps the current patch, and a record with none keeps none on rename', async ({ request, client }) => {
    const created = await (await postNamedBuild(request, saveBody('Named patch'), client)).json()
    const read = async () => (await request.get(namedBuildUrl(created.id), { timeout: 10_000 })).json()
    expect((await read()).dataPatch).toBe(snapshot.source.patch)
    expect(OLDER_PATCH).not.toBe(snapshot.source.patch)

    setStoredPatch('named-builds', created.id, OLDER_PATCH)
    const renamed = await patchNamedBuild(request, created.id, { name: 'Renamed' }, client, owner(created.editSecret, 1))
    expect(renamed.status(), await renamed.text()).toBe(200)
    expect(await read()).toMatchObject({ revision: 2, dataPatch: OLDER_PATCH })

    const updated = await putNamedBuild(request, created.id, saveBody('Updated'), client, owner(created.editSecret, 2))
    expect(updated.status(), await updated.text()).toBe(200)
    expect(await read()).toMatchObject({ revision: 3, dataPatch: snapshot.source.patch })

    setStoredPatch('named-builds', created.id, undefined)
    const renamedAgain = await patchNamedBuild(request, created.id, { name: 'Renamed again' }, client, owner(created.editSecret, 3))
    expect(renamedAgain.status(), await renamedAgain.text()).toBe(200)
    const unstamped = await read()
    expect(unstamped.revision).toBe(4)
    expect(Object.keys(unstamped)).not.toContain('dataPatch')

    const restamped = await putNamedBuild(request, created.id, saveBody('Updated again'), client, owner(created.editSecret, 4))
    expect(restamped.status(), await restamped.text()).toBe(200)
    expect(await read()).toMatchObject({ revision: 5, dataPatch: snapshot.source.patch })
  })
})

test.describe('build set', () => {
  test('a body with dataPatch is a 400 naming the field', async ({ request }) => {
    const response = await postBuildSet(request, { name: 'Forged', members: [A], dataPatch: snapshot.source.patch })
    expect(response.status()).toBe(400)
    expect(JSON.stringify(await response.json())).toContain('dataPatch')
  })

  test('create stores the current patch, and an update of a set saved on an older patch or none stamps the current patch and the request members', async ({ request }) => {
    const createResponse = await postBuildSet(request, { name: 'Set patch', members: [A, B] })
    expect(createResponse.status(), await createResponse.text()).toBe(201)
    const created = await createResponse.json()
    const read = async () => (await request.get(buildSetUrl(created.id), { timeout: 10_000 })).json()
    expect((await read()).dataPatch).toBe(snapshot.source.patch)
    expect(OLDER_PATCH).not.toBe(snapshot.source.patch)

    setStoredPatch('build-sets', created.id, OLDER_PATCH)
    expect((await read()).dataPatch).toBe(OLDER_PATCH)
    const first = await putBuildSet(request, created.id, { name: 'Set patch', members: [B] }, owner(created.editSecret, 1))
    expect(first.status(), await first.text()).toBe(200)
    expect(await read()).toMatchObject({ revision: 2, members: [B], dataPatch: snapshot.source.patch })

    setStoredPatch('build-sets', created.id, undefined)
    expect(Object.keys(await read())).not.toContain('dataPatch')
    const second = await putBuildSet(request, created.id, { name: 'Set patch', members: [A] }, owner(created.editSecret, 2))
    expect(second.status(), await second.text()).toBe(200)
    expect(await read()).toMatchObject({ revision: 3, members: [A], dataPatch: snapshot.source.patch })
  })
})
