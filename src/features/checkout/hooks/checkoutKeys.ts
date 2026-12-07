import type { Language } from '@/shared/i18n/language'
import type { FulfillmentMethod } from '../types/checkout'

/** Options and quotes carry localized text, so their keys end with the content language. */
export const checkoutKeys = {
  all: ['checkout'] as const,
  options: (language: Language) => [...checkoutKeys.all, 'options', language] as const,
  quotes: (cartId: string | null) => [...checkoutKeys.all, 'quote', cartId] as const,
  quote: (cartId: string | null, method: FulfillmentMethod | null, language: Language) =>
    [...checkoutKeys.quotes(cartId), method, language] as const,
  payment: (paymentId: string) => [...checkoutKeys.all, 'payment', paymentId] as const,
  mockPayment: (providerPaymentId: string) => [...checkoutKeys.all, 'mockPayment', providerPaymentId] as const,
}
