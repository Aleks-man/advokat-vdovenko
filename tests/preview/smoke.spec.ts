import { test, expect } from '@playwright/test'

for (const width of [390, 1280]) {
  test('built pages and navigation work at width ' + width, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 })
    const errors: string[] = []
    page.on('pageerror', (error) => errors.push(error.message))
    page.on('requestfailed', (request) => errors.push(request.url()))
    page.on('response', (response) => {
      // A cached asset can legitimately respond with 304 after a page reload.
      if (
        new URL(response.url()).pathname.startsWith('/assets/') &&
        !response.ok() &&
        response.status() !== 304
      ) {
        errors.push(response.status() + ' ' + response.url())
      }
    })

    for (const [path, title] of [
      ['/', 'Адвокат по уголовным делам'],
      ['/обо-мне', 'Обо мне'],
      ['/уголовная-защита', 'Уголовная защита'],
      ['/контакты', 'Контакты'],
    ]) {
      const response = await page.goto(path)
      expect(response?.status()).toBe(200)
      await expect(page).toHaveTitle(title + ' · Константин Вдовенко')
      await expect(page.getByRole('heading', { level: 1 })).toBeVisible()
      await expect(page.locator('#main-navigation a[aria-current="page"]')).toHaveAttribute(
        'href',
        path,
      )
      await expect(page.locator('header')).toHaveCSS('position', 'fixed')
      await page.evaluate(() => document.fonts.ready)
    }

    if (width === 390) await page.locator('.menu-toggle').click()
    await page.locator('#main-navigation a[href="/"]').click()
    await expect(page).toHaveURL('/')
    await expect(page.getByRole('heading', { level: 1 })).toContainText('Константин')

    const missing = await page.goto('/missing-page')
    expect(missing?.status()).toBe(404)
    await expect(page.getByText('404 / Страница не найдена')).toBeVisible()
    await page.getByRole('link', { name: 'На главную', exact: true }).click()
    await expect(page).toHaveURL('/')
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible()
    expect(errors).toEqual([])
  })
}
