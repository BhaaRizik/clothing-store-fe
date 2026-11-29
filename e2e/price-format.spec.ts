import { expect, test, type Locator } from '@playwright/test'
import { EASTERN_ARABIC_DIGITS, LANGUAGES, type Language } from './support/languages'
import { mockStoreApi, seedCartId } from './support/storeApi'

const BIDI_MARKS = /[\u200e\u200f\u061c]/g

const visibleText = async (locator: Locator) =>
  (await locator.evaluate((element) => (element as HTMLElement).innerText)).replace(BIDI_MARKS, '').replace(/\s+/g, ' ').trim()

const expected: Record<Language, { sale: string; original: string; subtotal: string; originalLabel: string }> = {
  he: { sale: '999.00 ₪', original: '1,249.90 ₪', subtotal: '1,998.00 ₪', originalLabel: 'מחיר מקורי:' },
  en: { sale: '₪999.00', original: '₪1,249.90', subtotal: '₪1,998.00', originalLabel: 'Original price:' },
  ar: { sale: '999.00 ₪', original: '1,249.90 ₪', subtotal: '1,998.00 ₪', originalLabel: 'السعر الأصلي:' },
}

for (const copy of Object.values(LANGUAGES)) {
  test.describe(`price formatting (${copy.code})`, () => {
    test.use({ locale: copy.browserLocale })

    test('prices use the language format in ILS with Western digits', async ({ page }) => {
      await mockStoreApi(page, { cart: [{ variantId: 'wool-coat-v-white-m', quantity: 2 }] })
      await seedCartId(page)
      const main = page.getByRole('main')
      const { sale, original, subtotal, originalLabel } = expected[copy.code]

      await page.goto('/products/wool-coat')
      await expect(page.getByRole('heading', { level: 1, name: 'Wool Coat' })).toBeVisible()
      const price = main.locator('p').filter({ has: page.locator('s') }).first()
      await expect(price).toBeVisible()
      const priceText = await visibleText(price)
      expect(priceText).toContain(sale)
      expect(priceText).toContain(original)
      expect(await visibleText(price.locator('s'))).toBe(`${originalLabel} ${original}`)

      await page.goto('/categories/women')
      await expect(main.getByRole('article')).toHaveCount(20)
      const card = main.getByRole('article').filter({ has: page.getByRole('link', { name: 'Wool Coat' }) })
      expect(await visibleText(card)).toContain(original)
      const bodyText = await visibleText(page.locator('body'))
      expect(bodyText).toMatch(/\b20\b/)
      expect(bodyText).not.toMatch(EASTERN_ARABIC_DIGITS)

      await page.goto('/cart')
      const summary = main.getByRole('region', { name: copy.summary })
      await expect(summary).toBeVisible()
      expect(await visibleText(summary)).toContain(subtotal)
      expect(await visibleText(summary)).toMatch(/\b2\b/)
      expect(await visibleText(page.locator('body'))).not.toMatch(EASTERN_ARABIC_DIGITS)
    })
  })
}
