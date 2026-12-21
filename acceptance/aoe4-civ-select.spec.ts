import { expect } from '@playwright/test'
import { gatedTest, openPage } from './helpers'

const test = gatedTest('aoe4-civ-select')

const FIELDS = [
  { label: 'Civ', control: 'civ-select' },
  { label: 'Build', control: 'build-order-select' },
  { label: 'Duration (seconds)', control: 'duration-seconds' },
] as const

test.describe('the Civ select in the run bar', () => {
  test('it is full size like the Build select, and every run bar label sits directly above its own control', async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 800 })
    await openPage(page)
    await expect(page.getByTestId('civ-select')).toBeVisible()
    const read = () =>
      page.evaluate((fields) => {
        const bar = document.querySelector('[data-testid="run-bar"]')!.getBoundingClientRect()
        const measure = (label: string, control: string) => {
          const node = document.querySelector(`[data-testid="${control}"]`)!
          const text = [...document.querySelectorAll('label')].find((el) => el.textContent === label)!
          const field = text.parentElement!.getBoundingClientRect()
          const box = node.getBoundingClientRect()
          const labelBox = text.getBoundingClientRect()
          return {
            control,
            fontSize: getComputedStyle(node).fontSize,
            height: box.height,
            gap: box.top - labelBox.bottom,
            underLabel: box.left >= field.left - 0.5 && box.right <= field.right + 0.5,
            inBar: box.left >= bar.left - 0.5 && box.right <= bar.right + 0.5 && box.top >= bar.top - 0.5 && box.bottom <= bar.bottom + 0.5,
            labelAbove: labelBox.bottom <= box.top + 0.5 && labelBox.left >= field.left - 0.5,
          }
        }
        return fields.map((f) => measure(f.label, f.control))
      }, FIELDS)
    await expect(async () => {
      const [civ, build, duration] = await read()
      expect(civ.fontSize).toBe(build.fontSize)
      expect(civ.height).toBe(build.height)
      for (const field of [civ, build, duration]) {
        expect(field.labelAbove, field.control).toBe(true)
        expect(field.underLabel, field.control).toBe(true)
        expect(field.inBar, field.control).toBe(true)
        expect(field.gap, field.control).toBeLessThanOrEqual(8)
      }
    }).toPass()
  })
})
