import { test, expect } from '@playwright/test'
import { listBuilds } from '../lib/aoe4-build-order/builds'
import { formatBuildOrderText } from '../lib/aoe4-build-order/parse-text'
import { buildOrderFrom } from './helpers'

test.describe('buildOrderFrom', () => {
  for (const build of listBuilds()) {
    test(`returns the checked order for the formatted ${build.name}`, () => {
      const order = buildOrderFrom(formatBuildOrderText(build))
      expect(order.start).toStrictEqual(build.start)
      expect(order.steps).toStrictEqual(build.steps)
    })
  }

  test('throws with the issue message for an unknown unit', () => {
    expect(() => buildOrderFrom('start -> sheep\nproduce knigt from stable')).toThrow('line 2: unknown unit "knigt"')
  })

  const ABBASID_STEPS = ['start -> sheep', '@0:00 build house-of-wisdom from sheep'].join('\n')

  test('converts a civ abbasid text with an Abbasid-only id to an Abbasid order', () => {
    expect(buildOrderFrom(`civ: abbasid\n${ABBASID_STEPS}`).civ).toBe('abbasid')
  })

  test('throws for an Abbasid-only id when the text has no civ line', () => {
    expect(() => buildOrderFrom(ABBASID_STEPS)).toThrow('unknown building "house-of-wisdom"')
  })

  test('converts a text with no civ line to an English order', () => {
    expect(buildOrderFrom('start -> sheep\nproduce knight from stable').civ).toBe('english')
  })
})
