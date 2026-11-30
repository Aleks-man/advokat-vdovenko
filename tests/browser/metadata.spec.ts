import { test, expect } from '@playwright/test'

test('initial HTML exposes distinct page previews with JavaScript disabled', async ({
  browser,
  baseURL,
}) => {
  const context = await browser.newContext({ javaScriptEnabled: false, baseURL })
  try {
    const page = await context.newPage()
    const descriptions = new Set<string>()
    for (const [path, title] of [
      ['/', 'Адвокат по уголовным делам'],
      ['/обо-мне', 'Обо мне'],
      ['/уголовная-защита', 'Уголовная защита'],
      ['/контакты', 'Контакты'],
    ]) {
      await page.goto(path)
      const fullTitle = `${title} · Константин Вдовенко`
      await expect(page).toHaveTitle(fullTitle)
      await expect(page.locator('meta[property="og:title"]')).toHaveAttribute('content', fullTitle)
      const description = await page.locator('meta[name="description"]').getAttribute('content')
      expect(description!.length).toBeGreaterThan(60)
      expect(descriptions.has(description!)).toBe(false)
      descriptions.add(description!)
      const canonical = await page.locator('link[rel="canonical"]').getAttribute('href')
      expect(decodeURI(new URL(canonical!).pathname)).toBe(path)
      await expect(page.locator('meta[property="og:url"]')).toHaveAttribute('content', canonical!)
      await expect(page.locator('meta[name="twitter:card"]')).toHaveAttribute(
        'content',
        'summary_large_image',
      )
    }
    const image = await page.request.get('/social-preview.png')
    expect(image.ok()).toBe(true)
    expect(image.headers()['content-type']).toContain('image/png')
  } finally {
    await context.close()
  }
})

test('client navigation updates metadata without duplicates and clears canonical on 404', async ({
  page,
}) => {
  await page.goto('/')
  const homeDescription = await page.locator('meta[name="description"]').getAttribute('content')
  await page.locator('#main-navigation a[href="/обо-мне"]').click()
  await expect(page).toHaveTitle('Обо мне · Константин Вдовенко')
  await expect(page.locator('meta[name="description"]')).not.toHaveAttribute(
    'content',
    homeDescription!,
  )
  await expect(page.locator('meta[name="description"]')).toHaveCount(1)
  await expect(page.locator('meta[property="og:title"]')).toHaveCount(1)
  await expect(page.locator('link[rel="canonical"]')).toHaveCount(1)
  await page.goto('/missing-page')
  await expect(page).toHaveTitle('Страница не найдена · Константин Вдовенко')
  await expect(page.locator('link[rel="canonical"]')).toHaveCount(0)
  await expect(page.locator('meta[property="og:url"]')).toHaveCount(0)
  await page.getByRole('link', { name: 'На главную', exact: true }).click()
  await expect(page.locator('meta[name="description"]')).toHaveAttribute(
    'content',
    homeDescription!,
  )
  await expect(page.locator('link[rel="canonical"]')).toHaveCount(1)
})
