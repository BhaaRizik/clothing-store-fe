import { expect, test, type Page } from '@playwright/test'
import { cartLink, languageSwitcher, mainNav } from './support/header'
import { LANGUAGE_STORAGE_KEY, LANGUAGES, type LanguageCopy } from './support/languages'
import { expectFullyInViewport, expectMinTouchTarget, expectResponsivePage } from './support/layout'
import { CATALOG_TEXT, linenShirtVariant, mockStoreApi, seedCartId } from './support/storeApi'

const { he, en, ar } = LANGUAGES

declare global {
  interface Window {
    __e2eNoReload?: string
  }
}

async function tabTo(page: Page, copy: LanguageCopy) {
  const target = languageSwitcher(page, copy)
  for (let i = 0; i < 15; i++) {
    await page.keyboard.press('Tab')
    if (await target.evaluate((element) => element === document.activeElement)) return target
  }
  throw new Error('The language switcher is not reachable with Tab')
}

async function expectLanguage(page: Page, copy: LanguageCopy) {
  const html = page.locator('html')
  await expect(html).toHaveAttribute('lang', copy.code)
  await expect(html).toHaveAttribute('dir', copy.dir)
  await expect(languageSwitcher(page, copy)).toHaveValue(copy.code)
}

test.describe('language switcher', () => {
  test('offers the three languages, each named in its own language', async ({ page }) => {
    await mockStoreApi(page)
    await page.goto('/categories')
    const switcher = languageSwitcher(page, he)
    await expectFullyInViewport(switcher)
    await expectMinTouchTarget(switcher)
    await expect(switcher).toHaveValue('he')
    const options = switcher.locator('option')
    await expect(options).toHaveText([he.optionName, en.optionName, ar.optionName])
    expect(await options.evaluateAll((elements) => elements.map((option) => option.getAttribute('lang')))).toEqual(['he', 'en', 'ar'])
  })

  test('is operated by keyboard only and switches text, title, lang and dir without a reload, keeping route and cart', async ({ page }) => {
    await mockStoreApi(page, { cart: [{ variantId: linenShirtVariant('v-navy-m'), quantity: 2 }] })
    await seedCartId(page)
    await page.goto('/categories')
    await expectLanguage(page, he)
    await expect(page).toHaveTitle(`${he.categoriesPageTitle} | Clothing Store`)
    await expect(cartLink(page, he.cartWithTwo)).toBeVisible()
    await page.evaluate(() => {
      window.__e2eNoReload = 'kept'
    })

    const switcher = await (await tabTo(page, he)).elementHandle()
    await page.keyboard.press('e')

    await expectLanguage(page, en)
    await expect(page.getByRole('heading', { level: 1, name: en.categoriesTitle })).toBeVisible()
    await expect(page).toHaveTitle(`${en.categoriesPageTitle} | Clothing Store`)
    // The header departments are refetched in the new content language.
    await expect(mainNav(page, en).getByRole('link', { name: CATALOG_TEXT.women.en, exact: true })).toBeVisible()
    await expect(page.getByRole('contentinfo').getByRole('link', { name: en.allCategories, exact: true })).toBeVisible()
    await expect(cartLink(page, en.cartWithTwo)).toBeVisible()
    await expect(page).toHaveURL(/\/categories$/)
    await expect(languageSwitcher(page, en)).toBeFocused()
    expect(await page.evaluate(() => window.__e2eNoReload)).toBe('kept')
    expect(await switcher!.evaluate((element) => element.isConnected && element === document.activeElement)).toBe(true)
    await expectResponsivePage(page)

    await languageSwitcher(page, en).selectOption('ar')
    await expectLanguage(page, ar)
    await expect(page.getByRole('heading', { level: 1, name: ar.categoriesTitle })).toBeVisible()
    await expect(page).toHaveTitle(`${ar.categoriesPageTitle} | Clothing Store`)
    await expect(cartLink(page, ar.cartWithTwo)).toBeVisible()
    expect(await page.evaluate(() => window.__e2eNoReload)).toBe('kept')
    await expectResponsivePage(page)
  })

  test('the choice is kept on the current product page and persists across a reload', async ({ page }) => {
    await mockStoreApi(page)
    await page.goto('/products/linen-shirt')
    await expect(page.getByRole('button', { name: he.addToCart })).toBeVisible()

    await languageSwitcher(page, he).selectOption('en')
    await expectLanguage(page, en)
    await expect(page).toHaveURL(/\/products\/linen-shirt$/)
    await expect(page.getByRole('button', { name: en.addToCart })).toBeVisible()
    await expect(page).toHaveTitle('Linen Shirt | Clothing Store')
    expect(await page.evaluate((key) => window.localStorage.getItem(key), LANGUAGE_STORAGE_KEY)).toBe('en')

    await page.evaluate(() => {
      window.__e2eNoReload = 'before-reload'
    })
    await page.reload()
    expect(await page.evaluate(() => window.__e2eNoReload)).toBeUndefined()
    await expectLanguage(page, en)
    await expect(page.getByRole('button', { name: en.addToCart })).toBeVisible()

    await page.goto('/cart')
    await expectLanguage(page, en)
    await expect(page.getByRole('heading', { level: 1, name: en.cartTitle })).toBeVisible()
  })

  test('a stored choice wins over the browser language', async ({ page }) => {
    await mockStoreApi(page)
    await page.addInitScript((key) => window.localStorage.setItem(key, 'ar'), LANGUAGE_STORAGE_KEY)
    await page.goto('/cart')
    await expectLanguage(page, ar)
    await expect(page.getByRole('heading', { level: 1, name: ar.cartTitle })).toBeVisible()
  })

  test('an invalid stored value is ignored', async ({ page }) => {
    await mockStoreApi(page)
    await page.addInitScript((key) => window.localStorage.setItem(key, 'xx'), LANGUAGE_STORAGE_KEY)
    await page.goto('/cart')
    await expectLanguage(page, he)
  })
})

const detection: { locale: string; expected: LanguageCopy }[] = [
  { locale: 'ar', expected: ar },
  { locale: 'ar-EG', expected: ar },
  { locale: 'en-US', expected: en },
  { locale: 'he-IL', expected: he },
  { locale: 'fr-FR', expected: he },
]

for (const { locale, expected } of detection) {
  test.describe(`first visit with browser locale ${locale}`, () => {
    test.use({ locale })

    test(`opens in ${expected.optionName}`, async ({ page }) => {
      await mockStoreApi(page)
      await page.goto('/cart')
      await expectLanguage(page, expected)
      await expect(page.getByRole('heading', { level: 1, name: expected.cartTitle })).toBeVisible()
      await expect(page).toHaveTitle(`${expected.cartTitle} | Clothing Store`)
      expect(await page.evaluate((key) => window.localStorage.getItem(key), LANGUAGE_STORAGE_KEY)).toBeNull()
    })
  })
}
