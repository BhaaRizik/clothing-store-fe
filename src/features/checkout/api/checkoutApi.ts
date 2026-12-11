import { customerBearer } from '@/features/auth'
import { CART_ID_HEADER } from '@/features/cart'
import { contentLanguageHeaders } from '@/shared/api/contentLanguage'
import { httpClient } from '@/shared/api/httpClient'
import type { Language } from '@/shared/i18n/language'
import type {
  CheckoutOptionsResponse,
  CheckoutQuoteResponse,
  CompleteMockPaymentResponse,
  MockPaymentOutcome,
  MockPaymentResponse,
  PaymentStatusResponse,
  QuoteRequest,
  StartPaymentRequest,
  StartPaymentResponse,
} from '../types/checkout'

export const CHECKOUT_TOKEN_HEADER = 'X-Checkout-Token'

const withCart = (cartId: string, language: Language) => ({
  headers: { [CART_ID_HEADER]: cartId, ...contentLanguageHeaders(language) },
})

const paymentPath = (paymentId: string) => `/checkout/payments/${encodeURIComponent(paymentId)}`
const mockPaymentPath = (providerPaymentId: string) => `/payments/mock/${encodeURIComponent(providerPaymentId)}`

/** The enabled fulfillment methods with their fees; instructions are in `language`. */
export async function getCheckoutOptions(language: Language): Promise<CheckoutOptionsResponse> {
  const { data } = await httpClient.get<CheckoutOptionsResponse>('/checkout/options', {
    headers: contentLanguageHeaders(language),
  })
  return data
}

/** Revalidated lines and totals. Rejects with 404 CART_NOT_FOUND, 409 CART_EMPTY or 400 VALIDATION_ERROR. */
export async function getCheckoutQuote(cartId: string, body: QuoteRequest, language: Language): Promise<CheckoutQuoteResponse> {
  const { data } = await httpClient.post<CheckoutQuoteResponse>('/checkout/quote', body, withCart(cartId, language))
  return data
}

/**
 * Starts paying for the cart. With `customerToken` the order is placed for the signed-in customer (an invalid or
 * expired token is rejected with 401); without it, as a guest. Rejects with 400 VALIDATION_ERROR (field errors),
 * 404 CART_NOT_FOUND, 409 CART_EMPTY, 409 CHECKOUT_ITEMS_UNAVAILABLE or 409 CHECKOUT_TOTAL_CHANGED.
 */
export async function startPayment(
  cartId: string,
  body: StartPaymentRequest,
  language: Language,
  customerToken: string | null = null,
): Promise<StartPaymentResponse> {
  const { headers } = withCart(cartId, language)
  const { data } = await httpClient.post<StartPaymentResponse>('/checkout/payments', body, {
    headers: customerToken ? { ...headers, ...customerBearer(customerToken) } : headers,
  })
  return data
}

/** Rejects with 404 PAYMENT_NOT_FOUND for an unknown payment or a wrong token. */
export async function getPaymentStatus(paymentId: string, accessToken: string): Promise<PaymentStatusResponse> {
  const { data } = await httpClient.get<PaymentStatusResponse>(paymentPath(paymentId), {
    headers: { [CHECKOUT_TOKEN_HEADER]: accessToken },
  })
  return data
}

/** The simulated provider's payment page data. Rejects with 404 PAYMENT_NOT_FOUND or 409 PAYMENT_EXPIRED. */
export async function getMockPayment(providerPaymentId: string): Promise<MockPaymentResponse> {
  const { data } = await httpClient.get<MockPaymentResponse>(mockPaymentPath(providerPaymentId))
  return data
}

/** Simulates the customer's decision on the provider page; answers where the provider sends the customer back. */
export async function completeMockPayment(
  providerPaymentId: string,
  outcome: MockPaymentOutcome,
): Promise<CompleteMockPaymentResponse> {
  const { data } = await httpClient.post<CompleteMockPaymentResponse>(`${mockPaymentPath(providerPaymentId)}/complete`, {
    outcome,
  })
  return data
}
