import { expect, test } from '@playwright/test'
import { mockApi } from './support/mockApi'

test('the homepage renders in Hebrew, right to left, without a backend', async ({ page }) => {
  await mockApi(page, {
    '/promotions': [],
    '/categories': [
      { id: 'c1', slug: 'women', name: 'Women', description: null, imageUrl: null, displayOrder: 1 },
    ],
    '/products': {
      items: [
        { id: 'p1', slug: 'linen-shirt', name: 'Linen Shirt', primaryImage: null, price: { amount: '149.90', currency: 'ILS' }, salePrice: null },
      ],
      page: 0,
      size: 8,
      totalItems: 1,
      totalPages: 1,
    },
  })

  await page.goto('/')

  await expect(page.locator('html')).toHaveAttribute('lang', 'he')
  await expect(page.locator('html')).toHaveAttribute('dir', 'rtl')
  await expect(page.getByRole('heading', { level: 1, name: 'ברוכים הבאים אל Clothing Store' })).toBeVisible()
  const main = page.getByRole('main')
  await expect(main.getByRole('link', { name: 'Women' })).toBeVisible()
  await expect(main.getByRole('link', { name: 'Linen Shirt' })).toBeVisible()

  // Nothing overflows the viewport horizontally.
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)
  expect(overflow).toBeLessThanOrEqual(0)
})
