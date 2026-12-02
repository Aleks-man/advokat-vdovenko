import AxeBuilder from '@axe-core/playwright'
import { test, expect, type Page } from '@playwright/test'
import { routes } from '../../front/src/app/routes'

async function expectAccessible(page: Page) {
  await page.evaluate(() => document.fonts.ready)
  const results = await new AxeBuilder({ page })
    .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa', 'best-practice'])
    .analyze()
  // Contrast over images and gradients can remain inconclusive and needs manual review.
  const violations = results.violations.map(({ id, help, nodes }) => ({
    id,
    help,
    targets: nodes.map(({ target }) => target),
  }))
  expect(violations, page.url()).toEqual([])
}

for (const width of [390, 1280]) {
  test(
    'pages have no automatically detected accessibility violations at width ' + width,
    async ({ page }) => {
      test.setTimeout(90000)
      await page.emulateMedia({ reducedMotion: 'reduce' })
      await page.setViewportSize({ width, height: 900 })
      for (const path of [...Object.values(routes).map((route) => route.path), '/missing-page']) {
        await page.goto(path)
        await expect(page.getByRole('heading', { level: 1 })).toBeVisible()
        await expectAccessible(page)
      }
    },
  )

  test('expanded answers and materials remain accessible at width ' + width, async ({ page }) => {
    test.setTimeout(60000)
    await page.emulateMedia({ reducedMotion: 'reduce' })
    await page.setViewportSize({ width, height: 900 })
    for (const path of [routes.about.path, routes.practice.path]) {
      await page.goto(path)
      const triggers = page.locator('main .accordion-item button[aria-expanded]')
      expect(await triggers.count()).toBeGreaterThan(0)
      for (const trigger of await triggers.all()) {
        await trigger.click()
        await expect(trigger).toHaveAttribute('aria-expanded', 'true')
      }
      await expectAccessible(page)
    }
  })
}

test('open mobile menu has no automatically detected accessibility violations', async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.setViewportSize({ width: 390, height: 900 })
  await page.goto(routes.home.path)
  const toggle = page.locator('.menu-toggle')
  await toggle.click()
  await expect(toggle).toHaveAttribute('aria-expanded', 'true')
  await expect(page.locator('#main-navigation')).toBeVisible()
  await expectAccessible(page)
})
