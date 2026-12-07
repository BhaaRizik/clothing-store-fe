import type { Page } from '@playwright/test'
import { json } from './mockApi'
import type { StoreApi } from './storeApi'

export const PAYMENT_ID = 'pay-e2e-1'
export const PROVIDER_PAYMENT_ID = 'mock-e2e-1'
export const ORDER_NUMBER = 'CS-2026-000777'
const PAYMENT_TOKEN = 'payment-token-e2e'
const ORDER_TOKEN = 'order-token-e2e'

type Money = { amount: string; currency: string }
type Outcome = 'SUCCEEDED' | 'FAILED' | 'CANCELLED'

const ils = (amount: number): Money => ({ amount: amount.toFixed(2), currency: 'ILS' })

export type CheckoutApi = {
  /** Bodies of `POST /checkout/payments`, in order. */
  payments: unknown[]
  outcome: () => Outcome | null
}

/**
 * Mocks checkout, the simulated payment provider and orders on top of `mockStoreApi` (registered after it, so these
 * routes win; anything else falls back to the store mock). Like the backend's mock provider, the payment's
 * `redirectUrl` is the store's own mock payment page and the provider returns the customer to the result page.
 */
export async function mockCheckoutApi(page: Page, store: StoreApi): Promise<CheckoutApi> {
  let outcome: Outcome | null = null
  let contactName = ''
  let method: 'DELIVERY' | 'PICKUP' = 'PICKUP'
  const payments: unknown[] = []

  const quote = (fulfillment: 'DELIVERY' | 'PICKUP') => {
    const cart = store.cart()
    const subtotal = Number(cart.subtotal.amount)
    const fee = fulfillment === 'DELIVERY' ? 25 : 0
    return {
      items: cart.items.map(({ originalPrice: _originalPrice, ...item }) => item),
      subtotal: cart.subtotal,
      deliveryFee: ils(fee),
      total: ils(subtotal + fee),
      canPay: cart.items.length > 0,
    }
  }

  await page.route('**/api/v1/**', async (route) => {
    const request = route.request()
    const url = new URL(request.url())
    const path = url.pathname.replace(/^.*\/api\/v1/, '')
    const verb = request.method()

    if (verb === 'GET' && path === '/checkout/options') {
      return json(route, {
        fulfillmentMethods: [
          { method: 'DELIVERY', fee: ils(25), instructions: null },
          { method: 'PICKUP', fee: ils(0), instructions: 'Herzl 1, Haifa. Sun–Thu 10:00–19:00.' },
        ],
        currency: 'ILS',
        paymentProvider: 'MOCK',
      })
    }
    if (verb === 'POST' && path === '/checkout/quote') {
      return json(route, quote((request.postDataJSON() as { fulfillmentMethod: 'DELIVERY' | 'PICKUP' }).fulfillmentMethod))
    }
    if (verb === 'POST' && path === '/checkout/payments') {
      const body = request.postDataJSON() as { contact: { fullName: string }; fulfillmentMethod: 'DELIVERY' | 'PICKUP' }
      payments.push(body)
      contactName = body.contact.fullName
      method = body.fulfillmentMethod
      outcome = null
      return json(
        route,
        {
          paymentId: PAYMENT_ID,
          accessToken: PAYMENT_TOKEN,
          status: 'PENDING',
          redirectUrl: `${new URL(page.url()).origin}/checkout/mock-payment/${PROVIDER_PAYMENT_ID}`,
          expiresAt: new Date(Date.now() + 15 * 60_000).toISOString(),
        },
        201,
      )
    }
    if (verb === 'GET' && path === `/payments/mock/${PROVIDER_PAYMENT_ID}`) {
      return json(route, { amount: quote(method).total, status: outcome ?? 'PENDING', expiresAt: new Date(Date.now() + 600_000).toISOString() })
    }
    if (verb === 'POST' && path === `/payments/mock/${PROVIDER_PAYMENT_ID}/complete`) {
      outcome = (request.postDataJSON() as { outcome: Outcome }).outcome
      return json(route, { returnUrl: `${new URL(page.url()).origin}/checkout/result/${PAYMENT_ID}` })
    }
    if (verb === 'GET' && path === `/checkout/payments/${PAYMENT_ID}`) {
      if (request.headers()['x-checkout-token'] !== PAYMENT_TOKEN) return json(route, { status: 404, code: 'PAYMENT_NOT_FOUND' }, 404)
      const succeeded = outcome === 'SUCCEEDED'
      return json(route, {
        status: outcome ?? 'PENDING',
        orderNumber: succeeded ? ORDER_NUMBER : null,
        orderAccessToken: succeeded ? ORDER_TOKEN : null,
      })
    }
    if (verb === 'GET' && path === `/orders/${ORDER_NUMBER}`) {
      if (request.headers()['x-order-token'] !== ORDER_TOKEN) return json(route, { status: 404, code: 'ORDER_NOT_FOUND' }, 404)
      const { items: quoted, subtotal, deliveryFee, total } = quote(method)
      return json(route, {
        orderNumber: ORDER_NUMBER,
        createdAt: new Date().toISOString(),
        items: quoted.map(({ status: _status, priceChanged: _priceChanged, ...item }) => item),
        subtotal,
        deliveryFee,
        total,
        fulfillment: { method, address: null, pickupInstructions: method === 'PICKUP' ? 'Herzl 1, Haifa' : null },
        contactName,
        paymentStatus: 'PAID',
      })
    }
    return route.fallback()
  })

  return { payments, outcome: () => outcome }
}
