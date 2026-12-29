import { expect, test } from '@playwright/test'
import { cartLink, expectUsableHeader } from './support/header'
import { ALL_LANGUAGES } from './support/languages'
import { expectFullyInViewport, expectMinTouchTarget, expectResponsivePage } from './support/layout'
import { CATALOG_TEXT, linenShirtVariant, mockStoreApi, PAGE_SIZE, WOMEN_PRODUCT_COUNT } from './support/storeApi'

for (const copy of ALL_LANGUAGES) {
  test.describe(`core shopping flow (${copy.code})`, () => {
    test.use({ locale: copy.browserLocale })

    test('browse, load more, pick a variant, add to cart, change quantity and remove', async ({ page }) => {
      const api = await mockStoreApi(page)
      // Catalog content arrives in the UI language.
      const linenShirt = CATALOG_TEXT.linenShirt[copy.code]
      const women = CATALOG_TEXT.women[copy.code]
      const navy = CATALOG_TEXT.navy[copy.code]
      const white = CATALOG_TEXT.white[copy.code]
      const main = page.getByRole('main')

      await page.goto('/')
      await expect(page.locator('html')).toHaveAttribute('lang', copy.code)
      await expect(page.locator('html')).toHaveAttribute('dir', copy.dir)
      await expect(page.getByRole('heading', { level: 1, name: copy.homeHeading })).toBeVisible()
      await expect(main.getByRole('link', { name: linenShirt })).toBeVisible()
      await expectUsableHeader(page, copy)
      await expectResponsivePage(page)

      await page.getByRole('contentinfo').getByRole('link', { name: copy.allCategories, exact: true }).click()
      await expect(page).toHaveURL(/\/categories$/)
      await expect(page.getByRole('heading', { level: 1, name: copy.categoriesTitle })).toBeVisible()
      await expect(main.getByRole('link', { name: women, exact: true })).toBeVisible()
      await expectResponsivePage(page)

      await main.getByRole('link', { name: women, exact: true }).click()
      await expect(page.getByRole('heading', { level: 1, name: women })).toBeVisible()
      const cards = main.getByRole('article')
      await expect(cards).toHaveCount(PAGE_SIZE)
      const loadMore = main.getByRole('button', { name: copy.loadMore })
      await expectFullyInViewport(loadMore)
      await expectMinTouchTarget(loadMore)
      await expectResponsivePage(page)
      await loadMore.click()
      await expect(cards).toHaveCount(WOMEN_PRODUCT_COUNT)
      await expect(loadMore).toHaveCount(0)
      await expect(main.getByRole('link', { name: `Product ${PAGE_SIZE + 1}`, exact: true })).toBeFocused()
      await expectResponsivePage(page)

      await page.evaluate(() => window.scrollTo(0, 0))
      await main.getByRole('link', { name: linenShirt, exact: true }).click()
      await expect(page).toHaveURL(/\/products\/linen-shirt$/)
      await expect(page.getByRole('heading', { level: 1, name: linenShirt })).toBeVisible()
      const colors = main.getByRole('group', { name: copy.color })
      const sizes = main.getByRole('group', { name: copy.size })
      for (const option of [colors.getByRole('radio', { name: navy }), colors.getByRole('radio', { name: white })]) {
        await expectFullyInViewport(option)
        await expectMinTouchTarget(option)
      }
      for (const size of ['S', 'M', 'L']) await expectFullyInViewport(sizes.getByRole('radio', { name: new RegExp(`^${size}\\b`) }))
      const addToCart = main.getByRole('button', { name: copy.addToCart })
      await expectFullyInViewport(addToCart)
      await expectFullyInViewport(main.getByRole('button', { name: copy.increase }))
      await expectResponsivePage(page)

      await colors.getByRole('radio', { name: navy }).click()
      await expect(colors.getByRole('radio', { name: navy })).toBeChecked()
      const sizeM = main.getByRole('radio', { name: 'M', exact: true })
      await sizeM.focus()
      await page.keyboard.press('Space')
      await expect(sizeM).toBeChecked()
      await addToCart.focus()
      await page.keyboard.press('Enter')
      await expect(main.getByRole('status').filter({ hasText: copy.added })).toBeVisible()
      await expect(cartLink(page, copy.cartWithOne)).toBeVisible()
      expect(api.cartLines()).toEqual([{ variantId: linenShirtVariant('v-navy-m'), quantity: 1 }])
      await expectResponsivePage(page)

      await cartLink(page, copy.cartWithOne).click()
      await expect(page).toHaveURL(/\/cart$/)
      await expect(page.getByRole('heading', { level: 1, name: copy.cartTitle })).toBeVisible()
      await expect(main.getByRole('link', { name: linenShirt })).toBeVisible()
      const increase = main.getByRole('button', { name: copy.increase })
      const remove = main.getByRole('button', { name: copy.removeLabel(linenShirt) })
      await expectFullyInViewport(increase)
      await expectMinTouchTarget(increase)
      await expectFullyInViewport(remove)
      await expectFullyInViewport(main.getByRole('heading', { name: copy.summary }))
      await expectUsableHeader(page, copy, copy.cartWithOne)
      await expectResponsivePage(page)

      await increase.click()
      await expect(cartLink(page, copy.cartWithTwo)).toBeVisible()
      expect(api.cartLines()).toEqual([{ variantId: linenShirtVariant('v-navy-m'), quantity: 2 }])
      await expectResponsivePage(page)

      await remove.click()
      await expect(page.getByRole('heading', { name: copy.emptyCart })).toBeVisible()
      await expect(cartLink(page, copy.cart)).toBeVisible()
      await expect(page.getByRole('heading', { level: 1, name: copy.cartTitle })).toBeFocused()
      expect(api.cartLines()).toEqual([])
      await expectResponsivePage(page)
    })
  })
}
