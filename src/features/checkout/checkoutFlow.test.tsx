import { screen, waitFor, within } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { readCartId, writeCartId } from '@/features/cart/utils/cartIdStorage'
import { CART_ID } from '@/test/cart'
import { deliveryAndPickup, makeOrder, makeQuote, ORDER_NUMBER, ORDER_TOKEN, PAYMENT_ID, PAYMENT_TOKEN, PROVIDER_PAYMENT_ID } from '@/test/checkout'
import { ok, problem } from '@/test/fakeBackend'
import { ils } from '@/test/fixtures'
import { installLocalizedStore } from '@/test/localizedStore'
import { renderApp } from '@/test/renderApp'
import type { MockPaymentOutcome } from './types/checkout'

/** The store backend with one cart line, plus checkout, the mock provider and orders. */
function installCheckoutBackend() {
  let outcome: MockPaymentOutcome | null = null
  const backend = installLocalizedStore({
    cart: [{ variantId: 'v-white-m', quantity: 2 }],
    routes: {
      'GET /checkout/options': () => ok(deliveryAndPickup()),
      'POST /checkout/quote': () => ok(makeQuote('PICKUP')),
      'POST /checkout/payments': () => ({
        status: 201,
        body: {
          paymentId: PAYMENT_ID,
          accessToken: PAYMENT_TOKEN,
          status: 'PENDING',
          redirectUrl: `${window.location.origin}/checkout/mock-payment/${PROVIDER_PAYMENT_ID}`,
          expiresAt: '2026-12-04T10:30:00Z',
        },
      }),
      [`GET /payments/mock/${PROVIDER_PAYMENT_ID}`]: () => ok({ amount: ils('299.80'), status: 'PENDING', expiresAt: '2026-12-04T10:30:00Z' }),
      [`POST /payments/mock/${PROVIDER_PAYMENT_ID}/complete`]: ({ request }) => {
        outcome = (request.body as { outcome: MockPaymentOutcome }).outcome
        return ok({ returnUrl: `${window.location.origin}/checkout/result/${PAYMENT_ID}` })
      },
      [`GET /checkout/payments/${PAYMENT_ID}`]: () =>
        ok(
          outcome === 'SUCCEEDED'
            ? { status: 'SUCCEEDED', orderNumber: ORDER_NUMBER, orderAccessToken: ORDER_TOKEN }
            : { status: outcome ?? 'PENDING', orderNumber: null, orderAccessToken: null },
        ),
      [`GET /orders/${ORDER_NUMBER}`]: ({ request }) =>
        request.orderToken === ORDER_TOKEN
          ? ok(makeOrder({ fulfillment: { method: 'PICKUP', address: null, pickupInstructions: null } }))
          : problem(404, 'ORDER_NOT_FOUND'),
    },
  })
  return backend
}

async function checkoutAndPay(user: ReturnType<typeof renderApp>['user'], choice: string) {
  await user.click(await screen.findByRole('link', { name: 'Proceed to checkout' }))
  await user.type(await screen.findByLabelText('Full name'), 'Dana Levi')
  await user.type(screen.getByLabelText('Email'), 'dana@example.com')
  await user.type(screen.getByLabelText('Phone'), '050-1234567')
  await user.click(screen.getByRole('radio', { name: /Store pickup/ }))
  const pay = screen.getByRole('button', { name: 'Continue to payment' })
  await waitFor(() => expect(pay).toBeEnabled())
  await user.click(pay)
  await user.click(await screen.findByRole('button', { name: choice }))
}

const cartLink = () => within(screen.getByRole('banner')).getByRole('link', { name: /^Cart/ })

describe('checkout and payment through the app routes', () => {
  it('pays successfully: the order is confirmed and the cart is cleared', async () => {
    writeCartId(CART_ID)
    const backend = installCheckoutBackend()
    const { user, router } = renderApp('/cart')
    await waitFor(() => expect(cartLink()).toHaveAccessibleName('Cart, 2 items'))

    await checkoutAndPay(user, 'Pay (simulate success)')

    expect(await screen.findByRole('heading', { level: 1, name: 'Thank you, your order is confirmed' })).toBeInTheDocument()
    expect(router.state.location.pathname).toBe(`/orders/${ORDER_NUMBER}`)
    expect(screen.getByText(ORDER_NUMBER)).toBeVisible()
    expect(screen.getByText('Name').nextElementSibling).toHaveTextContent('Dana Levi')
    expect(readCartId()).toBeNull()
    await waitFor(() => expect(cartLink()).toHaveAccessibleName('Cart'))
    expect(backend.requestsTo('POST /checkout/payments')[0]?.body).toMatchObject({ expectedTotal: ils('299.80') })
  })

  it('declined payment: says so, keeps the cart and offers to try again', async () => {
    writeCartId(CART_ID)
    installCheckoutBackend()
    const { user } = renderApp('/cart')

    await checkoutAndPay(user, 'Simulate decline')

    expect(await screen.findByRole('heading', { level: 1, name: 'Your payment was declined' })).toBeInTheDocument()
    expect(screen.queryByText(/Thank you/)).not.toBeInTheDocument()
    expect(readCartId()).toBe(CART_ID)
    expect(cartLink()).toHaveAccessibleName('Cart, 2 items')
    await user.click(screen.getByRole('link', { name: 'Try again' }))
    expect(await screen.findByRole('heading', { level: 1, name: 'Checkout' })).toBeInTheDocument()
  })
})
