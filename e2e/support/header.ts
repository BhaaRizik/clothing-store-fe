import type { Page } from '@playwright/test'
import type { LanguageCopy } from './languages'
import { expectFullyInViewport, expectNoOverlap } from './layout'

export const header = (page: Page) => page.getByRole('banner')

export const languageSwitcher = (page: Page, copy: LanguageCopy) => header(page).getByRole('combobox', { name: copy.switcherLabel })

export const cartLink = (page: Page, name: string | RegExp) => header(page).getByRole('link', { name, exact: typeof name === 'string' })

export async function expectUsableHeader(page: Page, copy: LanguageCopy, cartName: string = copy.cart): Promise<void> {
  const controls = {
    brand: header(page).getByRole('link', { name: 'Clothing Store', exact: true }),
    categories: header(page).getByRole('link', { name: copy.categoriesNav, exact: true }),
    cart: cartLink(page, cartName),
    switcher: languageSwitcher(page, copy),
  }
  await page.evaluate(() => window.scrollTo(0, 0))
  for (const control of Object.values(controls)) await expectFullyInViewport(control)
  await expectNoOverlap(controls)
}
