import type { CartItem } from '@/features/cart'
import type { Money } from '@/shared/types/money'

export const FULFILLMENT_METHODS = ['DELIVERY', 'PICKUP'] as const

export type FulfillmentMethod = (typeof FULFILLMENT_METHODS)[number]

/** An enabled way to receive the order; the fee and instructions are set by the store. */
export type FulfillmentOption = {
  method: FulfillmentMethod
  fee: Money
  /** Pickup point or delivery notes in the requested language. */
  instructions: string | null
}

export type CheckoutOptionsResponse = {
  fulfillmentMethods: FulfillmentOption[]
  currency: string
  paymentProvider: string
}

/** A quoted line: the cart line's product fields, with prices and availability revalidated at checkout. */
export type QuoteItem = Pick<
  CartItem,
  'variantId' | 'productId' | 'productSlug' | 'productName' | 'image' | 'size' | 'color' | 'quantity' | 'status' | 'priceChanged'
> & {
  unitPrice: Money
  lineTotal: Money
}

/** All amounts are computed by the backend; `canPay` is false while any line is unavailable or short on stock. */
export type CheckoutQuoteResponse = {
  items: QuoteItem[]
  subtotal: Money
  deliveryFee: Money
  total: Money
  canPay: boolean
}

export type QuoteRequest = {
  fulfillmentMethod: FulfillmentMethod
}

export type CheckoutContact = {
  fullName: string
  email: string
  phone: string
}

export type DeliveryAddress = {
  city: string
  street: string
  houseNumber: string
  apartment?: string
  postalCode?: string
  notes?: string
}

export type StartPaymentRequest = {
  contact: CheckoutContact
  fulfillmentMethod: FulfillmentMethod
  /** Only for DELIVERY. */
  address?: DeliveryAddress
  /** The total the customer saw; the backend rejects the payment with CHECKOUT_TOTAL_CHANGED if it differs. */
  expectedTotal: Money
}

export type StartPaymentResponse = {
  paymentId: string
  /** Proves this browser started the payment; needed to read its status. */
  accessToken: string
  status: 'PENDING'
  /** Where the payment provider takes the customer to pay (may be another origin). */
  redirectUrl: string
  expiresAt: string
}

export type PaymentStatus = 'PENDING' | 'SUCCEEDED' | 'FAILED' | 'CANCELLED' | 'EXPIRED' | 'REFUNDED'

export type PaymentStatusResponse = {
  status: PaymentStatus
  orderNumber: string | null
  orderAccessToken: string | null
}

export type MockPaymentOutcome = 'SUCCEEDED' | 'FAILED' | 'CANCELLED'

export type MockPaymentResponse = {
  amount: Money
  status: string
  expiresAt: string
}

export type CompleteMockPaymentResponse = {
  returnUrl: string
}
