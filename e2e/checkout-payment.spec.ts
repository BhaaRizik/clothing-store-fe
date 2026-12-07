import { expect, test, type Page } from '@playwright/test'
import { ORDER_NUMBER, mockCheckoutApi } from './support/checkoutApi'
import { cartLink } from './support/header'
import { expectResponsivePage } from './support/layout'
import { CATALOG_TEXT, linenShirtVariant, mockStoreApi } from './support/storeApi'

test.use({ locale: 'en-US' })

/** Browse to the Linen Shirt, add navy M to the cart and open checkout from the cart. */
async function addToCartAndCheckout(page: Page) {
  const main = page.getByRole('main')
  await page.goto('/categories/women')
  await main.getByRole('link', { name: CATALOG_TEXT.linenShirt.en, exact: true }).click()
  await expect(page.getByRole('heading', { level: 1, name: CATALOG_TEXT.linenShirt.en })).toBeVisible()
  await main.getByRole('group', { name: 'Color' }).getByRole('radio', { name: CATALOG_TEXT.navy.en }).click()
  await main.getByRole('radio', { name: 'M', exact: true }).check()
  await main.getByRole('button', { name: 'Add to cart' }).click()
  await expect(cartLink(page, 'Cart, 1 item')).toBeVisible()

  await cartLink(page, 'Cart, 1 item').click()
  await main.getByRole('link', { name: 'Proceed to checkout' }).click()
  await expect(page).toHaveURL(/\/checkout$/)
  await expect(page.getByRole('heading', { level: 1, name: 'Checkout' })).toBeVisible()
}

async function fillCheckoutAndPay(page: Page) {
  const main = page.getByRole('main')
  await main.getByLabel('Full name').fill('Dana Levi')
  await main.getByLabel('Email').fill('dana@example.com')
  await main.getByLabel('Phone').fill('050-123-4567')
  await main.getByRole('radio', { name: /Delivery/ }).check()
  await main.getByLabel('City').fill('Haifa')
  await main.getByLabel('Street').fill('Herzl')
  await main.getByLabel('House number').fill('12')
  await expect(main.getByRole('region', { name: 'Order summary' })).toContainText('₪174.90')
  await expectResponsivePage(page)
  await main.getByRole('button', { name: 'Continue to payment' }).click()

  await expect(page).toHaveURL(/\/checkout\/mock-payment\//)
  await expect(page.getByText('Simulated payment — no card is needed and nothing is charged.')).toBeVisible()
  await expect(main.getByRole('textbox')).toHaveCount(0)
  await expectResponsivePage(page)
}

test('successful mock payment: the order is confirmed with its number and the cart is emptied', async ({ page }) => {
  const store = await mockStoreApi(page)
  const checkout = await mockCheckoutApi(page, store)

  await addToCartAndCheckout(page)
  await fillCheckoutAndPay(page)
  await page.getByRole('button', { name: 'Pay (simulate success)' }).click()

  await expect(page).toHaveURL(new RegExp(`/orders/${ORDER_NUMBER}$`))
  await expect(page.getByRole('heading', { level: 1, name: 'Thank you, your order is confirmed' })).toBeVisible()
  await expect(page.getByText(ORDER_NUMBER, { exact: true })).toBeVisible()
  await expect(cartLink(page, 'Cart')).toBeVisible()
  await expectResponsivePage(page)
  expect(checkout.payments).toEqual([
    {
      contact: { fullName: 'Dana Levi', email: 'dana@example.com', phone: '050-123-4567' },
      fulfillmentMethod: 'DELIVERY',
      address: { city: 'Haifa', street: 'Herzl', houseNumber: '12' },
      expectedTotal: { amount: '174.90', currency: 'ILS' },
    },
  ])
})

test('declined mock payment: the failure is shown and the cart keeps its items', async ({ page }) => {
  const store = await mockStoreApi(page)
  await mockCheckoutApi(page, store)

  await addToCartAndCheckout(page)
  await fillCheckoutAndPay(page)
  await page.getByRole('button', { name: 'Simulate decline' }).click()

  await expect(page).toHaveURL(/\/checkout\/result\//)
  await expect(page.getByRole('heading', { level: 1, name: 'Your payment was declined' })).toBeVisible()
  await expect(page.getByText(/Thank you/)).toHaveCount(0)
  await expect(cartLink(page, 'Cart, 1 item')).toBeVisible()
  expect(store.cartLines()).toEqual([{ variantId: linenShirtVariant('v-navy-m'), quantity: 1 }])

  await page.getByRole('link', { name: 'Try again' }).click()
  await expect(page.getByRole('heading', { level: 1, name: 'Checkout' })).toBeVisible()
})
