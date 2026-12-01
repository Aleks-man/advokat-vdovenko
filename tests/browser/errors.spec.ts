import { test, expect, type Page } from '@playwright/test'

async function simulateRenderFailure(page: Page, modulePath: string, component: string) {
  const pattern = '**/src/' + modulePath + '*'
  await page.route(pattern, async (route) => {
    const response = await route.fetch()
    const source = await response.text()
    const entry = 'function ' + component + '() {'
    expect(source).toContain(entry)
    const headers: Record<string, string> = { ...response.headers(), 'cache-control': 'no-store' }
    delete headers.etag
    delete headers['last-modified']
    await route.fulfill({
      response,
      headers,
      body: source.replace(entry, entry + ' throw new Error("Simulated render failure");'),
    })
  })
  return () => page.unroute(pattern)
}

test('render failure shows an accessible recovery screen and reload restores the page', async ({
  page,
}) => {
  for (const width of [320, 1440]) {
    await page.setViewportSize({ width, height: 900 })
    const restore = await simulateRenderFailure(page, 'pages/Home/components/Hero/Hero.tsx', 'Hero')
    await page.goto('/')
    const heading = page.getByRole('heading', { name: 'Не удалось открыть страницу' })
    await expect(heading).toBeVisible()
    await expect(heading).toBeFocused()
    await expect(page.getByRole('main')).toHaveCount(1)
    await expect(page.locator('body')).not.toContainText('Simulated render failure')
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true)
    await page.keyboard.press('Tab')
    await expect(page.getByRole('button', { name: 'Перезагрузить' })).toBeFocused()
    await restore()
    await page.keyboard.press('Enter')
    await expect(page.locator('.hero')).toBeVisible()
    await expect(heading).toHaveCount(0)
  }
})

test('render failure during navigation is caught and reload retries the current route', async ({
  page,
}) => {
  const restore = await simulateRenderFailure(page, 'pages/Practice/Practice.tsx', 'Practice')
  await page.goto('/')
  await expect(page.locator('.hero')).toBeVisible()
  await page.locator('.hero-actions a').first().click()
  await expect(page.getByRole('heading', { name: 'Связаться' })).toBeVisible()
  await page.locator('#main-navigation a[href="/уголовная-защита"]').click()
  const heading = page.getByRole('heading', { name: 'Не удалось открыть страницу' })
  await expect(heading).toBeVisible()
  await expect(page).toHaveURL('/уголовная-защита')
  await restore()
  await page.getByRole('button', { name: 'Перезагрузить' }).click()
  await expect(page.locator('.practice-stages')).toBeVisible()
  await expect(heading).toHaveCount(0)
})
