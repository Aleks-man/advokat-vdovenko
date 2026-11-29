import { test, expect } from '@playwright/test'

test('desktop navigation, stage links, legacy redirect and missing page', async ({ page }) => {
  const errors: string[] = []
  page.on('pageerror', (error) => errors.push(error.message))
  await page.goto('/')
  await page.evaluate(async () => {
    await document.fonts.ready
  })
  await expect(page.getByRole('heading', { level: 1 })).toContainText('Константин')
  await expect(page.locator('.about')).toHaveCount(0)
  await page.locator('.practice-row').first().click()
  await expect(page).toHaveURL('/уголовная-защита#stage-01')
  await expect(page.locator('#stage-01')).toBeInViewport()
  await page
    .getByRole('navigation', { name: 'Основная навигация' })
    .getByRole('link', { name: 'Обо мне' })
    .click()
  await expect(page).toHaveURL('/обо-мне')
  await expect(page.getByRole('heading', { level: 1 })).toContainText('Константин')
  await expect(page.locator('.about img')).toHaveCount(0)
  await expect(page.locator('.about-biography')).toBeVisible()
  await expect(page.locator('.about-facts > div')).toHaveCount(3)
  await page
    .getByRole('navigation', { name: 'Основная навигация' })
    .getByRole('link', { name: 'Контакты' })
    .click()
  await expect(page.getByRole('heading', { level: 1 })).toContainText('Связаться')
  await page.goto('/approach')
  await expect(page).toHaveURL('/обо-мне')
  await page.goto('/missing-page')
  await page.evaluate(async () => {
    await document.fonts.ready
  })
  await expect(page.getByText('404 / Страница не найдена')).toBeVisible()
  await page.getByRole('link', { name: 'На главную', exact: true }).click()
  await expect(page).toHaveURL('/')
  expect(errors).toEqual([])
})

test('page titles follow direct routes and the legacy redirect', async ({ page }) => {
  for (const [path, title] of [
    ['/', 'Адвокат по уголовным делам'],
    ['/уголовная-защита', 'Уголовная защита'],
    ['/обо-мне', 'Обо мне'],
    ['/контакты', 'Контакты'],
    ['/approach', 'Обо мне'],
    ['/missing-page', 'Страница не найдена'],
  ]) {
    await page.goto(path)
    await expect(page).toHaveTitle(title + ' · Константин Вдовенко')
  }
})

test('localized route titles match case, trailing slashes and encoded paths', async ({ page }) => {
  for (const [path, title] of [
    ['/обо-мне', 'Обо мне'],
    ['/уголовная-защита', 'Уголовная защита'],
    ['/контакты', 'Контакты'],
  ]) {
    for (const variant of [path + '/', path.toUpperCase(), encodeURI(path)]) {
      await page.goto(variant)
      await expect(page).toHaveTitle(title + ' · Константин Вдовенко')
      await expect(page.getByRole('heading', { level: 1 })).toBeVisible()
      await expect(page.locator('#main-navigation a[aria-current="page"]')).toHaveAttribute(
        'href',
        path,
      )
    }
  }
})

test('English URLs redirect to Russian paths and preserve query strings and anchors', async ({
  page,
}) => {
  for (const [oldPath, newPath] of [
    ['/about/', '/обо-мне'],
    ['/ABOUT', '/обо-мне'],
    ['/contacts', '/контакты'],
    ['/approach', '/обо-мне'],
  ]) {
    await page.goto(oldPath + '?source=legacy#main-content')
    await expect(page).toHaveURL(newPath + '?source=legacy#main-content')
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible()
  }
  const target = '/уголовная-защита?source=legacy#material-help-for-relative'
  await page.goto('/practice?source=legacy#material-help-for-relative')
  await expect(page).toHaveURL(target)
  const note = page.locator('#material-help-for-relative')
  await expect(note.getByRole('region')).toBeVisible()
  await expect(note.getByRole('button')).toBeInViewport()
  await page.reload()
  await expect(page).toHaveURL(target)
  await expect(note.getByRole('region')).toBeVisible()
})
