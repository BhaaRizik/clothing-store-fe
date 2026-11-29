import { expect, test, type Locator } from '@playwright/test'
import { languageSwitcher } from './support/header'
import { LANGUAGES, type Language } from './support/languages'
import { expectResponsivePage } from './support/layout'
import { CATALOG_TEXT, linenShirtVariant, mockStoreApi, seedCartId, type StoreApi } from './support/storeApi'

const { he, en, ar } = LANGUAGES

/** Content languages requested for a path (`/categories` → ['he', ...]), in request order. */
const languagesFor = (api: StoreApi, path: string) =>
  api.received.filter((request) => request.path === path).map((request) => request.acceptLanguage)

const directionOf = (locator: Locator) => locator.evaluate((element) => getComputedStyle(element).direction)

for (const copy of [he, ar]) {
  test.describe(`catalog content in ${copy.code}`, () => {
    test.use({ locale: copy.browserLocale })

    test('categories, products and colors come in the UI language, requested with Accept-Language', async ({ page }) => {
      const api = await mockStoreApi(page)
      const main = page.getByRole('main')
      const women = CATALOG_TEXT.women[copy.code]
      const linenShirt = CATALOG_TEXT.linenShirt[copy.code]

      await page.goto('/categories')
      await expect(main.getByRole('link', { name: women, exact: true })).toBeVisible()
      await expect(main.getByRole('link', { name: CATALOG_TEXT.women.en, exact: true })).toHaveCount(0)
      expect(languagesFor(api, '/categories')).toContain(copy.code)
      expect(languagesFor(api, '/categories').at(-1)).toBe(copy.code)

      await main.getByRole('link', { name: women, exact: true }).click()
      await expect(page.getByRole('heading', { level: 1, name: women })).toBeVisible()
      await expect(main.getByRole('link', { name: linenShirt, exact: true })).toBeVisible()
      const productLanguages = languagesFor(api, '/products')
      expect(productLanguages.length).toBeGreaterThan(0)
      expect(productLanguages.every((language) => language === copy.code)).toBe(true)

      await main.getByRole('link', { name: linenShirt, exact: true }).click()
      await expect(page.getByRole('heading', { level: 1, name: linenShirt })).toBeVisible()
      await expect(page).toHaveTitle(`${linenShirt} | Clothing Store`)
      const colors = main.getByRole('group', { name: copy.color })
      await expect(colors.getByRole('radio', { name: CATALOG_TEXT.navy[copy.code] })).toBeVisible()
      await expect(colors.getByRole('radio', { name: CATALOG_TEXT.white[copy.code] })).toBeVisible()
      expect(languagesFor(api, '/products/linen-shirt').at(-1)).toBe(copy.code)
      await expectResponsivePage(page)
    })

    test('a language switch refetches the content in the new language and keeps the selected color', async ({ page }) => {
      const api = await mockStoreApi(page)
      const main = page.getByRole('main')

      await page.goto('/products/linen-shirt')
      await expect(page.getByRole('heading', { level: 1, name: CATALOG_TEXT.linenShirt[copy.code] })).toBeVisible()
      await main.getByRole('group', { name: copy.color }).getByRole('radio', { name: CATALOG_TEXT.white[copy.code] }).click()

      await languageSwitcher(page, copy).selectOption('en')

      await expect(page.getByRole('heading', { level: 1, name: CATALOG_TEXT.linenShirt.en })).toBeVisible()
      await expect(main.getByRole('radio', { name: CATALOG_TEXT.white.en })).toBeChecked()
      await expect(main.getByRole('group', { name: `${en.color}: ${CATALOG_TEXT.white.en}` })).toBeVisible()
      expect(languagesFor(api, '/products/linen-shirt')).toContain(copy.code)
      expect(languagesFor(api, '/products/linen-shirt').at(-1)).toBe('en')

      const other = copy.code === 'he' ? ar : he
      await languageSwitcher(page, en).selectOption(other.code)
      await expect(page.getByRole('heading', { level: 1, name: CATALOG_TEXT.linenShirt[other.code] })).toBeVisible()
      await expect(main.getByRole('radio', { name: CATALOG_TEXT.white[other.code] })).toBeChecked()
      expect(languagesFor(api, '/products/linen-shirt').at(-1)).toBe(other.code)
    })

    test('cart lines show the product and color names in the UI language', async ({ page }) => {
      const api = await mockStoreApi(page, { cart: [{ variantId: linenShirtVariant('v-navy-m'), quantity: 1 }] })
      await seedCartId(page)
      const main = page.getByRole('main')

      await page.goto('/cart')
      await expect(page.getByRole('heading', { level: 1, name: copy.cartTitle })).toBeVisible()
      await expect(main.getByRole('link', { name: CATALOG_TEXT.linenShirt[copy.code] })).toBeVisible()
      await expect(main.getByText(CATALOG_TEXT.navy[copy.code], { exact: true })).toBeVisible()
      const cartLanguages = languagesFor(api, '/cart')
      expect(cartLanguages.length).toBeGreaterThan(0)
      expect(cartLanguages.every((language) => language === copy.code)).toBe(true)
    })
  })
}

/**
 * Backend text is direction-isolated (`<bdi>` / `dir="auto"`), so it keeps its own direction when it differs from
 * the UI's: Latin text in the Hebrew/Arabic UI resolves left to right, Hebrew text in the English UI right to left.
 * (Without isolation each would inherit the page direction.)
 */
const mixed: { ui: (typeof LANGUAGES)[Language]; content: Language; direction: 'ltr' | 'rtl' }[] = [
  { ui: he, content: 'en', direction: 'ltr' },
  { ui: ar, content: 'en', direction: 'ltr' },
  { ui: en, content: 'he', direction: 'rtl' },
]

for (const { ui, content, direction } of mixed) {
  test.describe(`${content} content inside the ${ui.code} UI`, () => {
    test.use({ locale: ui.browserLocale })

    test(`category, product and cart-line color names resolve ${direction}`, async ({ page }) => {
      await mockStoreApi(page, { contentLanguage: content, cart: [{ variantId: linenShirtVariant('v-navy-m'), quantity: 1 }] })
      await seedCartId(page)
      const main = page.getByRole('main')
      await page.goto('/categories')
      expect(await page.locator('html').getAttribute('dir')).toBe(ui.dir)

      const category = main.getByRole('link', { name: CATALOG_TEXT.women[content], exact: true })
      await expect(category).toBeVisible()
      expect(await directionOf(category.locator('bdi'))).toBe(direction)
      expect(await directionOf(category)).toBe(ui.dir)

      await page.goto('/products/linen-shirt')
      const title = page.getByRole('heading', { level: 1, name: CATALOG_TEXT.linenShirt[content] })
      await expect(title).toBeVisible()
      expect(await directionOf(title.locator('bdi'))).toBe(direction)

      await page.goto('/cart')
      const color = main.getByText(CATALOG_TEXT.navy[content], { exact: true })
      await expect(color).toBeVisible()
      await expect(color).toHaveAttribute('dir', 'auto')
      expect(await directionOf(color)).toBe(direction)
      const lineName = main.getByRole('heading', { level: 2, name: CATALOG_TEXT.linenShirt[content] })
      expect(await directionOf(lineName.locator('bdi'))).toBe(direction)
    })
  })
}
