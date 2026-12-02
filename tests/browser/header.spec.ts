import { test, expect } from '@playwright/test'

test('header compacts on all screens without shifting page content', async ({ page }) => {
  test.setTimeout(60000)
  await page.emulateMedia({ reducedMotion: 'reduce' })
  for (const width of [1280, 1024, 961, 960, 840, 768, 721, 720, 390, 320]) {
    await page.setViewportSize({ width, height: 844 })
    await page.goto('/')
    await page.getByRole('heading', { level: 1 }).waitFor()
    await page.evaluate(() => document.fonts.ready)
    const header = page.locator('header')
    const mark = header.locator('.brand-mark')
    await expect(mark).toBeVisible()
    const originalHeroTop = await page
      .locator('.hero')
      .evaluate((element) => element.getBoundingClientRect().top + window.scrollY)
    await page.evaluate(() => window.scrollTo({ top: 500, behavior: 'instant' }))
    await expect(mark).toBeHidden()
    const bounds = await header.boundingBox()
    expect(bounds!.y).toBe(0)
    expect(bounds!.height).toBeLessThanOrEqual(68)
    expect(
      await page
        .locator('.hero')
        .evaluate((element) => element.getBoundingClientRect().top + window.scrollY),
    ).toBeCloseTo(originalHeroTop, 0)
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true)
    await expect(header.locator('.brand-name')).toContainText('Константин')
    await expect(header.locator('.header-contact')).toHaveAttribute('href', 'tel:+79999999999')
    if (width <= 720) {
      await page.getByRole('button', { name: 'Открыть меню' }).click()
      await page
        .getByRole('navigation', { name: 'Основная навигация' })
        .getByRole('link', { name: 'Контакты', exact: true })
        .click()
      await expect(page).toHaveURL('/контакты')
      await expect(mark).toBeVisible()
    } else {
      await page.evaluate(() => window.scrollTo({ top: 0, behavior: 'instant' }))
      await expect(mark).toBeVisible()
    }
  }
  await page.setViewportSize({ width: 1280, height: 844 })
  await page.goto('/')
  await page.getByRole('heading', { level: 1 }).waitFor()
  await page.evaluate(() => window.scrollTo({ top: 500, behavior: 'instant' }))
  await expect(page.locator('header .brand-mark')).toBeHidden()
  await page.setViewportSize({ width: 768, height: 844 })
  await expect(page.locator('header .brand-mark')).toBeHidden()
  await page.setViewportSize({ width: 1280, height: 844 })
  await expect(page.locator('header .brand-mark')).toBeHidden()
  await page.evaluate(() => window.scrollTo({ top: 0, behavior: 'instant' }))
  await expect(page.locator('header .brand-mark')).toBeVisible()
})

test('header content and hero share exact horizontal edges while scrolling', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  for (const width of [320, 390, 789, 960, 961, 1024, 1280, 1365, 1440, 1920]) {
    await page.setViewportSize({ width, height: 900 })
    await page.goto('/')
    await page.getByRole('heading', { level: 1 }).waitFor()
    for (const scroll of [0, 180]) {
      await page.evaluate((top) => window.scrollTo({ top, behavior: 'instant' }), scroll)
      const header = await page.locator('.header-inner').boundingBox()
      const hero = await page.locator('.hero').boundingBox()
      expect(Math.abs(header!.x - hero!.x)).toBeLessThan(0.1)
      expect(Math.abs(header!.x + header!.width - hero!.x - hero!.width)).toBeLessThan(0.1)
    }
  }
})

test('enlarged header text stays clear of controls and reserves space for the page', async ({
  page,
}) => {
  test.setTimeout(60000)
  await page.emulateMedia({ reducedMotion: 'reduce' })
  for (const width of [320, 390, 768, 1440]) {
    await page.setViewportSize({ width, height: 900 })
    await page.goto('/')
    await page.evaluate(() => document.fonts.ready)
    await page.locator('header').evaluate((header) => {
      const entries = Array.from(header.querySelectorAll<HTMLElement>('*')).map((element) => {
        const style = getComputedStyle(element)
        return {
          element,
          fontSize: parseFloat(style.fontSize),
          lineHeight: parseFloat(style.lineHeight),
        }
      })
      for (const { element, fontSize, lineHeight } of entries) {
        element.style.fontSize = fontSize * 2 + 'px'
        if (Number.isFinite(lineHeight)) element.style.lineHeight = lineHeight * 2 + 'px'
      }
    })
    await expect
      .poll(() =>
        page
          .locator('.header-space')
          .evaluate(
            (space) =>
              space.getBoundingClientRect().height >=
              space.querySelector('.brand')!.getBoundingClientRect().height,
          ),
      )
      .toBe(true)
    for (const top of [0, 500, 0]) {
      await page.evaluate((top) => window.scrollTo({ top, behavior: 'instant' }), top)
      if (top) await expect(page.locator('header')).toHaveClass(/header--compact/)
      else await expect(page.locator('header')).not.toHaveClass(/header--compact/)
      await expect
        .poll(() =>
          page.locator('header').evaluate((header) => {
            const compact = header.classList.contains('header--compact')
            const name = header
              .querySelector(compact ? '.header-compact-name' : '.brand-name')!
              .getBoundingClientRect()
            const brand = header.querySelector('.brand')!.getBoundingClientRect()
            const bounds = header.getBoundingClientRect()
            const controls = Array.from(
              header.querySelectorAll<HTMLElement>('.header-contact, .menu-toggle'),
            )
              .filter((element) => element.checkVisibility())
              .map((element) => element.getBoundingClientRect())
            return (
              name.right <= brand.right + 1 &&
              name.top >= bounds.top &&
              name.bottom <= bounds.bottom &&
              controls.every((control) => name.right <= control.left && control.right <= innerWidth)
            )
          }),
        )
        .toBe(true)
      if (!top) {
        await expect
          .poll(() =>
            page
              .locator('.header-space')
              .evaluate(
                (space) =>
                  space.getBoundingClientRect().height >=
                  space.querySelector('header')!.getBoundingClientRect().height - 1,
              ),
          )
          .toBe(true)
      }
    }
    if (width <= 720) {
      await page.locator('.menu-toggle').click()
      const lastLink = page.locator('.navigation-links a').last()
      await lastLink.scrollIntoViewIfNeeded()
      await expect(lastLink).toBeInViewport()
      await page.keyboard.press('Escape')
      await expect(page.locator('.menu-toggle')).toBeFocused()
    }
  }
})

test('header expands gradually instead of jumping to its content height', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' })
  for (const width of [390, 1280]) {
    await page.setViewportSize({ width, height: 900 })
    await page.goto('/')
    await page.evaluate(() => document.fonts.ready)
    const expandedHeight = await page
      .locator('header')
      .evaluate((header) => header.getBoundingClientRect().height)
    await page.evaluate(() => window.scrollTo({ top: 500, behavior: 'instant' }))
    await expect(page.locator('header .brand-mark')).toBeHidden()
    const sample = await page.locator('header').evaluate((header) => {
      const compactHeight = header.getBoundingClientRect().height
      return new Promise<{ compactHeight: number; intermediateHeight: number }>(
        (resolve, reject) => {
          const timer = window.setTimeout(() => {
            header.removeEventListener('transitionrun', onTransition)
            reject(new Error('Expected the header expansion transition'))
          }, 5000)
          const onTransition = (event: Event) => {
            if (event.target !== header || (event as TransitionEvent).propertyName !== 'min-height')
              return
            window.clearTimeout(timer)
            header.removeEventListener('transitionrun', onTransition)
            const animations = header.getAnimations({ subtree: true })
            for (const animation of animations) {
              animation.pause()
              animation.currentTime = Number(animation.effect!.getTiming().duration) * 0.02
            }
            const intermediateHeight = header.getBoundingClientRect().height
            for (const animation of animations) animation.finish()
            resolve({ compactHeight, intermediateHeight })
          }
          header.addEventListener('transitionrun', onTransition)
          window.scrollTo({ top: 0, behavior: 'instant' })
        },
      )
    })
    expect(sample.intermediateHeight).toBeGreaterThan(sample.compactHeight + 0.5)
    expect(sample.intermediateHeight).toBeLessThan(
      sample.compactHeight + (expandedHeight - sample.compactHeight) * 0.35,
    )
    await expect
      .poll(() =>
        page.locator('header').evaluate((header) => header.getBoundingClientRect().height),
      )
      .toBeCloseTo(expandedHeight, 0)
  }
})
