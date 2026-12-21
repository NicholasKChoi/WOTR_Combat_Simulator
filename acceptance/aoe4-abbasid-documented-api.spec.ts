import { readFileSync } from 'fs'
import { join } from 'path'
import { test, expect } from '@playwright/test'
import { SIMULATE_PATH, postSimulate } from './helpers'
import { schemas, spec } from './openapi-schemas'

// next dev compiles the route on its first request, which can take longer than a simulation.
const WARM_UP_TIMEOUT_MS = 60_000

test.describe.configure({ timeout: 60_000 })

const operation = spec.paths[SIMULATE_PATH].post
const requestExample = operation.requestBody.content['application/json'].examples.abbasid
const okExample = operation.responses['200'].content['application/json'].examples.abbasid

const abbasidData = JSON.parse(readFileSync(join(__dirname, '..', 'data', 'aoe4-build-order', 'aoe4world', 'abbasid.json'), 'utf8'))
const WING_IDS: string[] = [
  ...new Set<string>(abbasidData.technologies.filter((t: { classes: string[] }) => t.classes.includes('age_up_upgrade')).map((t: { baseId: string }) => t.baseId)),
]

test.describe('the Abbasid parts of the simulate API document', () => {
  test('the issue-code enum lists unmodeled-age-up', () => {
    expect(schemas.BuildOrderIssue.properties.code.enum).toContain('unmodeled-age-up')
  })

  test('the abbasid request example and its 200 example are both for the abbasid civ', () => {
    expect(requestExample.value.buildOrder.civ).toBe('abbasid')
    expect(okExample.value.civ).toBe('abbasid')
  })
})

test.describe('every Abbasid age-up technology', () => {
  test('the data holds age-up technologies', () => {
    expect(WING_IDS.length).toBeGreaterThan(0)
  })

  for (const tech of WING_IDS) {
    test(`researching ${tech} answers 400 with the unmodeled-age-up issue naming it`, async ({ request }) => {
      const { buildOrder } = requestExample.value
      const steps = [...buildOrder.steps, { action: 'research', tech }]
      const response = await postSimulate(request, { buildOrder: { ...buildOrder, steps } }, WARM_UP_TIMEOUT_MS)
      expect(response.status()).toBe(400)
      const { issues } = await response.json()
      expect(issues).toEqual([
        { code: 'unmodeled-age-up', message: `steps[${steps.length - 1}]: technology "${tech}" is an age-up the simulator does not model yet`, step: steps.length - 1 },
      ])
    })
  }
})
