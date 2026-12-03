import { test, expect } from '@playwright/test'

test('initial page load starts keyboard navigation at the skip link', async ({
  page,
  browserName,
}) => {
  test.skip(
    browserName === 'webkit' && process.platform === 'win32',
    'WebKit on Windows skips links during Tab navigation, including on a plain HTML page',
  )
  for (const width of [1280, 390]) {
    await page.setViewportSize({ width, height: 900 })
    for (const path of ['/', '/обо-мне', '/контакты', '/about', '/missing-page']) {
      await page.goto(path)
      await page.getByRole('heading', { level: 1 }).waitFor()
      await page.evaluate(() => document.fonts.ready)
      await expect(page.locator('main')).not.toBeFocused()
      await page.keyboard.press('Tab')
      await expect(page.locator('.skip-link')).toBeFocused()
      await expect(page.locator('.skip-link')).toBeInViewport()
      await page.keyboard.press('Tab')
      await expect(page.locator('header .brand')).toBeFocused()
    }
  }
})

test('skip link moves keyboard focus to the main content', async ({ page }) => {
  await page.goto('/')
  await page.getByRole('heading', { level: 1 }).waitFor()
  await page.locator('.skip-link').focus()
  await expect(page.locator('.skip-link')).toBeFocused()
  await page.keyboard.press('Enter')
  await expect(page.locator('main')).toBeFocused()
})

test('keyboard page navigation focuses the main content on desktop and mobile', async ({
  page,
}) => {
  for (const width of [1280, 390]) {
    await page.setViewportSize({ width, height: 900 })
    await page.goto('/')
    await page.getByRole('heading', { level: 1 }).waitFor()
    if (width === 390) {
      await page.locator('.menu-toggle').focus()
      await page.keyboard.press('Enter')
      await expect(page.locator('#main-navigation')).toBeVisible()
    }
    await page.locator('#main-navigation a[href="/контакты"]').focus()
    await page.keyboard.press('Enter')
    await expect(page).toHaveURL('/контакты')
    await expect(page.locator('main')).toBeFocused()
    await expect.poll(() => page.evaluate(() => window.scrollY)).toBe(0)
  }
})

test('keyboard material links focus the opened note', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  for (const width of [390, 1280]) {
    await page.setViewportSize({ width, height: 900 })
    await page.goto('/')
    await page.locator('.materials-preview-link').first().focus()
    await page.keyboard.press('Enter')
    const note = page.locator('#material-first-conversation')
    await expect(note.locator('h3')).toBeFocused()
    await expect(note.getByRole('region')).toBeVisible()
    await page.keyboard.press('Tab')
    await expect(note.getByRole('button')).toBeFocused()
  }
})
