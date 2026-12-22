import { readFileSync } from 'fs'
import { join } from 'path'
import { test, expect } from '@playwright/test'
import { SIMULATE_PATH, postSimulate } from './helpers'
import { expectValid, schemas, spec } from './openapi-schemas'

// next dev compiles the route on its first request, which can take longer than a simulation.
const WARM_UP_TIMEOUT_MS = 60_000

test.describe.configure({ timeout: 60_000 })

const operation = spec.paths[SIMULATE_PATH].post
const requestExample = operation.requestBody.content['application/json'].examples.abbasid
const okExample = operation.responses['200'].content['application/json'].examples.abbasid

const dataDir = join(__dirname, '..', 'data', 'aoe4-build-order')
const abbasidData = JSON.parse(readFileSync(join(dataDir, 'aoe4world', 'abbasid.json'), 'utf8'))
// The Golden Age models the boost tech's effect, so its research step gets no note.
const GOLDEN_AGE_BOOST_ID: string = JSON.parse(readFileSync(join(dataDir, 'rules', 'abbasid.json'), 'utf8')).goldenAge.boostedBy
const WING_IDS: string[] = [
  ...new Set<string>(abbasidData.technologies.filter((t: { classes: string[] }) => t.classes.includes('age_up_upgrade')).map((t: { baseId: string }) => t.baseId)),
]

test.describe('the Abbasid parts of the simulate API document', () => {
  test('the issue-code enum and its description do not list unmodeled-age-up', () => {
    const code = schemas.BuildOrderIssue.properties.code
    expect(code.enum).toContain('unknown-tech-effect')
    expect(code.enum).not.toContain('unmodeled-age-up')
    expect(code.description).not.toContain('unmodeled-age-up')
  })

  test('the abbasid request example and its 200 example are both for the abbasid civ', () => {
    expect(requestExample.value.buildOrder.civ).toBe('abbasid')
    expect(okExample.value.civ).toBe('abbasid')
  })
})

test.describe('every Abbasid age-up technology', () => {
  test('the data holds age-up technologies', () => {
    expect(WING_IDS.length).toBeGreaterThan(0)
    expect(WING_IDS).toContain(GOLDEN_AGE_BOOST_ID)
  })

  for (const tech of WING_IDS) {
    test(`researching ${tech} answers 200 and validates`, async ({ request }) => {
      const { buildOrder } = requestExample.value
      const steps = [...buildOrder.steps, { action: 'research', tech }]
      const response = await postSimulate(request, { buildOrder: { ...buildOrder, steps } }, WARM_UP_TIMEOUT_MS)
      expect(response.status(), await response.text()).toBe(200)
      const body = await response.json()
      expectValid('SimulationResult', body)
      const notedTechs = body.notes.filter((n: { step: number }) => n.step === steps.length - 1).map((n: { tech: string }) => n.tech)
      expect(notedTechs).toEqual(tech === GOLDEN_AGE_BOOST_ID ? [] : [tech])
    })
  }
})
