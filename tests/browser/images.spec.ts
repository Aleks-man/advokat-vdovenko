import { test, expect } from '@playwright/test'

for (const width of [390, 1920]) {
  test('document background loads near the viewport at ' + width + 'px', async ({ page }) => {
    await page.setViewportSize({ width, height: 900 })
    const imageRequests: string[] = []
    page.on('request', (request) => {
      if (request.url().includes('document-folio')) imageRequests.push(request.url())
    })
    await page.goto('/')
    const section = page.locator('.document-help')
    await expect(section).toBeAttached()
    await page.evaluate(() => document.fonts.ready)
    // Measure requests after the initial page resources have finished loading.
    await page.waitForLoadState('networkidle')
    expect(imageRequests).toHaveLength(0)
    const before = await section.evaluate((element) => ({
      top: element.getBoundingClientRect().top + scrollY,
      height: element.getBoundingClientRect().height,
    }))
    const imageResponse = page.waitForResponse((response) =>
      response.url().includes('document-folio'),
    )
    await section.scrollIntoViewIfNeeded()
    const response = await imageResponse
    expect(response.ok()).toBe(true)
    await response.finished()
    await expect(section).toHaveAttribute('data-background-ready', 'true')
    expect(
      await section.evaluate((element) => {
        const background = getComputedStyle(element, '::before').backgroundImage
        return background.includes('document-folio')
      }),
    ).toBe(true)
    const after = await section.evaluate((element) => ({
      top: element.getBoundingClientRect().top + scrollY,
      height: element.getBoundingClientRect().height,
    }))
    expect(after.top).toBeCloseTo(before.top, 0)
    expect(after.height).toBeCloseTo(before.height, 0)
    await page.evaluate(() => scrollTo({ top: 0, behavior: 'instant' }))
    await section.scrollIntoViewIfNeeded()
    expect(imageRequests).toHaveLength(1)
  })
}
