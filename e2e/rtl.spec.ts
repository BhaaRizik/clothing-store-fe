import { expect, test, type Locator } from '@playwright/test'
import { ALL_LANGUAGES } from './support/languages'
import { expectResponsivePage } from './support/layout'
import { CATALOG_TEXT, linenShirtVariant, LONG_CATEGORY_NAME, LONG_PRODUCT_NAME, mockStoreApi, seedCartId, UNBROKEN_PRODUCT_NAME } from './support/storeApi'

const EDGE_TOLERANCE = 2

const textEdges = (heading: Locator) =>
  heading.evaluate((element) => {
    const range = document.createRange()
    range.selectNodeContents(element)
    const text = range.getBoundingClientRect()
    const box = element.getBoundingClientRect()
    return { textLeft: text.left, textRight: text.right, boxLeft: box.left, boxRight: box.right }
  })

for (const copy of ALL_LANGUAGES) {
  test.describe(`direction and alignment (${copy.code})`, () => {
    test.use({ locale: copy.browserLocale })

    test(`<html> is lang=${copy.code} dir=${copy.dir} and headings start on the ${copy.dir === 'rtl' ? 'right' : 'left'}`, async ({ page }) => {
      await mockStoreApi(page)
      await page.goto('/categories')
      const html = page.locator('html')
      await expect(html).toHaveAttribute('lang', copy.code)
      await expect(html).toHaveAttribute('dir', copy.dir)
      expect(await html.evaluate((element) => getComputedStyle(element).direction)).toBe(copy.dir)

      const heading = page.getByRole('heading', { level: 1, name: copy.categoriesTitle })
      await expect(heading).toBeVisible()
      // Measure after the web fonts have swapped in; the fallback font has different metrics.
      await page.evaluate(() => document.fonts.ready)
      const edges = await textEdges(heading)
      if (copy.dir === 'rtl') {
        expect(Math.abs(edges.boxRight - edges.textRight)).toBeLessThanOrEqual(EDGE_TOLERANCE)
        expect(edges.textLeft).toBeGreaterThan(edges.boxLeft + EDGE_TOLERANCE)
      } else {
        expect(Math.abs(edges.textLeft - edges.boxLeft)).toBeLessThanOrEqual(EDGE_TOLERANCE)
        expect(edges.textRight).toBeLessThan(edges.boxRight - EDGE_TOLERANCE)
      }

      const brand = page.getByRole('banner').getByRole('link', { name: 'Clothing Store', exact: true })
      const brandBox = (await brand.boundingBox())!
      const headerInner = (await brand.evaluate((element) => {
        const parent = element.parentElement!
        const rect = parent.getBoundingClientRect()
        const style = getComputedStyle(parent)
        return {
          left: rect.left + parseFloat(style.paddingLeft),
          right: rect.right - parseFloat(style.paddingRight),
        }
      }))
      if (copy.dir === 'rtl') {
        expect(Math.abs(headerInner.right - (brandBox.x + brandBox.width))).toBeLessThanOrEqual(EDGE_TOLERANCE)
      } else {
        expect(Math.abs(brandBox.x - headerInner.left)).toBeLessThanOrEqual(EDGE_TOLERANCE)
      }

      const firstCard = page.getByRole('main').getByRole('link', { name: CATALOG_TEXT.women[copy.code], exact: true })
      const secondCard = page.getByRole('main').getByRole('link', { name: LONG_CATEGORY_NAME })
      const [first, second] = [(await firstCard.boundingBox())!, (await secondCard.boundingBox())!]
      if (Math.abs(first.y - second.y) < 1) {
        if (copy.dir === 'rtl') expect(first.x).toBeGreaterThan(second.x)
        else expect(first.x).toBeLessThan(second.x)
      }
    })

    test('the cart summary sits on the end side next to the lines on wide screens', async ({ page }, testInfo) => {
      test.skip((testInfo.project.use.viewport?.width ?? 0) < 1024, 'the cart is a single column below 1024px')
      await mockStoreApi(page, { cart: [{ variantId: linenShirtVariant('v-navy-m'), quantity: 1 }] })
      await seedCartId(page)
      await page.goto('/cart')
      const lines = page.getByRole('main').getByRole('list').first()
      const summary = page.getByRole('main').getByRole('region', { name: copy.summary })
      await expect(summary).toBeVisible()
      const [linesBox, summaryBox] = [(await lines.boundingBox())!, (await summary.boundingBox())!]
      if (copy.dir === 'rtl') expect(linesBox.x).toBeGreaterThan(summaryBox.x + summaryBox.width - EDGE_TOLERANCE)
      else expect(summaryBox.x).toBeGreaterThan(linesBox.x + linesBox.width - EDGE_TOLERANCE)
    })

    test('long English catalog names stay isolated and inside the layout', async ({ page }) => {
      await mockStoreApi(page)
      await page.goto('/categories')
      const longCategory = page.getByRole('main').getByRole('link', { name: LONG_CATEGORY_NAME })
      await expect(longCategory).toBeVisible()
      await expectResponsivePage(page)

      await longCategory.click()
      await expect(page.getByRole('heading', { level: 1, name: LONG_CATEGORY_NAME })).toBeVisible()
      await expect(page).toHaveTitle(`${LONG_CATEGORY_NAME} | Clothing Store`)
      await expectResponsivePage(page)

      await page.goto('/categories/women')
      for (const name of [LONG_PRODUCT_NAME, UNBROKEN_PRODUCT_NAME]) {
        const link = page.getByRole('main').getByRole('link', { name })
        await expect(link).toBeVisible()
        const fits = await link.evaluate((element) => {
          const cardBox = element.closest('article')!.getBoundingClientRect()
          const box = element.getBoundingClientRect()
          return box.left >= cardBox.left - 1 && box.right <= cardBox.right + 1
        })
        expect(fits, `${name} stays inside its card`).toBe(true)
        expect(await link.locator('bdi').evaluate((element) => getComputedStyle(element).direction)).toBe('ltr')
      }
      await expectResponsivePage(page)

      await page.goto('/products/oxford-shirt')
      const title = page.getByRole('heading', { level: 1, name: LONG_PRODUCT_NAME })
      await expect(title).toBeVisible()
      expect(await title.locator('bdi').evaluate((element) => getComputedStyle(element).direction)).toBe('ltr')
      await expectResponsivePage(page)

      await page.goto('/products/unbroken')
      await expect(page.getByRole('heading', { level: 1, name: UNBROKEN_PRODUCT_NAME })).toBeVisible()
      await expectResponsivePage(page)
    })
  })
}
