import type { CheckoutOptionsResponse, CheckoutQuoteResponse, QuoteItem } from '@/features/checkout/types/checkout'
import type { OrderResponse } from '@/features/orders'
import { ils } from './fixtures'

export const PAYMENT_ID = 'pay-1'
export const PAYMENT_TOKEN = 'payment-token-1'
export const PROVIDER_PAYMENT_ID = 'mock-1'
export const ORDER_NUMBER = 'CS-2026-000123'
export const ORDER_TOKEN = 'order-token-1'

export const deliveryAndPickup = (): CheckoutOptionsResponse => ({
  fulfillmentMethods: [
    { method: 'DELIVERY', fee: ils('25.00'), instructions: null },
    { method: 'PICKUP', fee: ils('0.00'), instructions: 'Herzl 1, Haifa. Sun–Thu 10:00–19:00.' },
  ],
  currency: 'ILS',
  paymentProvider: 'MOCK',
})

export function makeQuoteItem(overrides: Partial<QuoteItem> = {}): QuoteItem {
  return {
    variantId: 'v1',
    productId: 'p-1',
    productSlug: 'linen-shirt',
    productName: 'Linen Shirt',
    image: null,
    size: 'M',
    color: { code: 'navy', name: 'Navy', hexCode: '#1f2a44' },
    quantity: 2,
    unitPrice: ils('149.90'),
    lineTotal: ils('299.80'),
    status: 'AVAILABLE',
    priceChanged: false,
    ...overrides,
  }
}

/** A quote for the Linen Shirt line; delivery costs ₪25.00, pickup is free. */
export function makeQuote(method: 'DELIVERY' | 'PICKUP', overrides: Partial<CheckoutQuoteResponse> = {}): CheckoutQuoteResponse {
  const delivery = method === 'DELIVERY'
  return {
    items: [makeQuoteItem()],
    subtotal: ils('299.80'),
    deliveryFee: ils(delivery ? '25.00' : '0.00'),
    total: ils(delivery ? '324.80' : '299.80'),
    canPay: true,
    ...overrides,
  }
}

export function makeOrder(overrides: Partial<OrderResponse> = {}): OrderResponse {
  return {
    orderNumber: ORDER_NUMBER,
    createdAt: '2026-12-04T10:15:00Z',
    items: [
      {
        variantId: 'v1',
        productId: 'p-1',
        productSlug: 'linen-shirt',
        productName: 'Linen Shirt',
        image: null,
        size: 'M',
        color: { code: 'navy', name: 'Navy', hexCode: '#1f2a44' },
        quantity: 2,
        unitPrice: ils('149.90'),
        lineTotal: ils('299.80'),
      },
    ],
    subtotal: ils('299.80'),
    deliveryFee: ils('25.00'),
    total: ils('324.80'),
    fulfillment: {
      method: 'DELIVERY',
      address: { city: 'Haifa', street: 'Herzl', houseNumber: '12', apartment: '3', postalCode: null, notes: null },
      pickupInstructions: null,
    },
    contactName: 'Dana Levi',
    paymentStatus: 'PAID',
    ...overrides,
  }
}
