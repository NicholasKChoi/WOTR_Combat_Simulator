import { test, expect } from '@playwright/test'

for (const path of ['/', '/apps/combat-simulator', '/apps/aoe4-build-order']) {
  test(`${path} draws its text in the bundled font, not one installed on the machine`, async ({ page }) => {
    await page.goto(path)
    const session = await page.context().newCDPSession(page)
    await session.send('DOM.enable')
    await session.send('CSS.enable')
    const { root } = await session.send('DOM.getDocument')
    const { nodeId } = await session.send('DOM.querySelector', { nodeId: root.nodeId, selector: 'h1, h2' })
    await expect
      .poll(async () => (await session.send('CSS.getPlatformFontsForNode', { nodeId })).fonts.map((f) => [f.familyName, f.isCustomFont]))
      .toEqual([['Roboto', true]])
  })
}
