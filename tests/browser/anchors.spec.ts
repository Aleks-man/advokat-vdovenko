import { test, expect, type Page } from '@playwright/test'
import { routes } from '../../front/src/app/routes'

async function expectHeadingBelowHeader(page: Page, id: string) {
  await expect
    .poll(() =>
      page
        .locator('#' + id + ' h2')
        .evaluate(
          (heading) =>
            heading.getBoundingClientRect().top -
            document.querySelector('header')!.getBoundingClientRect().bottom,
        ),
    )
    .toBeGreaterThanOrEqual(8)
}

for (const width of [320, 390, 1280]) {
  test('stage anchors leave room for the header at width ' + width, async ({ page }) => {
    test.setTimeout(60000)
    await page.setViewportSize({ width, height: 900 })
    await page.emulateMedia({ reducedMotion: 'reduce' })
    const ids = ['stage-01', 'stage-02', 'stage-03', 'stage-04']
    for (const id of ids) {
      await page.goto(routes.practice.path + '#' + id)
      await page.reload()
      await page.evaluate(() => document.fonts.ready)
      await expectHeadingBelowHeader(page, id)
    }

    await page.goto(routes.practice.path)
    await expect(page.locator('header')).not.toHaveClass(/header--compact/)
    const enlargedText = await page.evaluate(() => {
      const selectors = [
        '.brand-name',
        '.brand-name > span',
        '.brand-name strong',
        '.brand-name small',
        '.header-compact-name',
        '.header-compact-name small',
        '.navigation a',
        '.header-contact',
      ]
      return selectors
        .map((selector) => {
          const style = getComputedStyle(document.querySelector('header ' + selector)!)
          const lineHeight = parseFloat(style.lineHeight)
          return (
            'header ' +
            selector +
            '{font-size:' +
            parseFloat(style.fontSize) * 2 +
            'px!important;' +
            (Number.isFinite(lineHeight) ? 'line-height:' + lineHeight * 2 + 'px!important;' : '') +
            '}'
          )
        })
        .join('')
    })
    await page.addInitScript((css) => {
      const addStyle = () => {
        const style = document.createElement('style')
        style.textContent = css
        document.documentElement.append(style)
      }
      if (document.documentElement) addStyle()
      else {
        const observer = new MutationObserver(() => {
          if (!document.documentElement) return
          observer.disconnect()
          addStyle()
        })
        observer.observe(document, { childList: true })
      }
    }, enlargedText)
    await page.reload()
    await page.evaluate(() => document.fonts.ready)
    for (const id of ids) {
      await page.locator('.practice-stage-nav a[href$="#' + id + '"]').click()
      await expectHeadingBelowHeader(page, id)
    }
    for (const id of ids) {
      await page.goto(routes.practice.path + '#' + id)
      await page.reload()
      await page.evaluate(() => document.fonts.ready)
      await expectHeadingBelowHeader(page, id)
    }
  })
}

test('keyboard anchor navigation continues from the selected section', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  for (const width of [320, 1280]) {
    await page.setViewportSize({ width, height: 900 })
    await page.goto(routes.practice.path)
    await page.evaluate(() => document.fonts.ready)
    const link = page.locator('.practice-stage-nav a[href$="#stage-03"]')
    await link.focus()
    await page.keyboard.press('Enter')
    const heading = page.locator('#stage-03 h2')
    await expect(heading).toBeFocused()
    await expect(heading).toBeInViewport()
    await expectHeadingBelowHeader(page, 'stage-03')
    await page.keyboard.press('Tab')
    await expect(page.locator('.useful-materials button').first()).toBeFocused()
    await link.focus()
    await page.keyboard.press('Enter')
    await expect(heading).toBeFocused()
    await expect(heading).toBeInViewport()

    await page.goto(routes.practice.path)
    await link.click()
    await expect(heading).toBeFocused()
    await expect(heading).toHaveCSS('outline-style', 'none')
    await expectHeadingBelowHeader(page, 'stage-03')
  }
})
