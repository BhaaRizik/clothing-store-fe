import { expect, test, type Locator, type Page } from '@playwright/test'
import { mainNav } from './support/header'
import { LANGUAGES, type LanguageCopy } from './support/languages'
import { LONG_CATEGORY_NAME, mockStoreApi } from './support/storeApi'

/** Geometry of a link relative to its department scroller (header, below 1024px). Negative = clipped. */
const inScroller = (link: Locator) =>
  link.evaluate((element) => {
    const scroller = element.closest('ul')!
    const item = element.getBoundingClientRect()
    const box = scroller.getBoundingClientRect()
    return { left: item.left - box.left, right: box.right - item.right, scrollLeft: scroller.scrollLeft }
  })

async function tabTo(page: Page, target: Locator) {
  for (let i = 0; i < 10; i++) {
    await page.keyboard.press('Tab')
    if (await target.evaluate((element) => element === document.activeElement)) return
  }
  throw new Error('The long department link is not reachable with Tab')
}

const longDepartment = (page: Page, copy: LanguageCopy) => mainNav(page, copy).getByRole('link', { name: LONG_CATEGORY_NAME })

// The scroller only exists below 1024px; this spec sets its own narrow viewports, so it runs in one project.
test.skip(({ viewport }) => viewport?.width !== 360, 'sets its own mobile viewports, so it runs in the 360px project only')

for (const code of ['en', 'he'] as const) {
  const copy = LANGUAGES[code]
  test.describe(`mobile department scroller (${code})`, () => {
    test.use({ locale: copy.browserLocale })

    for (const width of [320, 360]) {
      for (const reducedMotion of ['no-preference', 'reduce'] as const) {
        test(`at ${width}px a focused department is scrolled fully into view (${reducedMotion} motion)`, async ({ page }) => {
          await page.emulateMedia({ reducedMotion })
          await page.setViewportSize({ width, height: 700 })
          await mockStoreApi(page)
          await page.goto('/')
          await expect(page.locator('html')).toHaveAttribute('lang', code)

          const link = longDepartment(page, copy)
          await expect(link).toBeAttached()
          // Measure with the web fonts in place: the fallback font is narrower.
          await page.evaluate(() => document.fonts.ready)
          const before = await inScroller(link)
          const wasClipped = Math.min(before.left, before.right) < 0
          // At 320px the long name never fits next to the first department, so the test is meaningful there.
          if (width === 320) expect(wasClipped).toBe(true)

          await tabTo(page, link)

          // Fully inside the scroller, so the inset focus ring is visible too.
          await expect.poll(async () => {
            const { left, right } = await inScroller(link)
            return Math.min(left, right)
          }).toBeGreaterThanOrEqual(0)
          if (wasClipped) expect(Math.abs((await inScroller(link)).scrollLeft)).toBeGreaterThan(0)
          // The page itself never scrolls sideways.
          expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBeLessThanOrEqual(0)
        })
      }
    }
  })
}
