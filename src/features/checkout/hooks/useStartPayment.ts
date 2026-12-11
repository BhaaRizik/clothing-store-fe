import { useMutation } from '@tanstack/react-query'
import { withCustomerSession } from '@/features/auth'
import { currentLanguage } from '@/shared/i18n/i18n'
import { startPayment } from '../api/checkoutApi'
import type { StartPaymentRequest } from '../types/checkout'
import { paymentTokenStore } from '../utils/paymentTokenStorage'

type StartPaymentVariables = {
  cartId: string
  body: StartPaymentRequest
  /** The signed-in customer's token, or null for a guest checkout. */
  customerToken: string | null
}

/**
 * Starts the payment and keeps its access token for this tab, so its status can be read on return. A signed-in
 * customer's rejected token (401) ends their session.
 */
export function useStartPayment() {
  return useMutation({
    mutationFn: ({ cartId, body, customerToken }: StartPaymentVariables) =>
      customerToken
        ? withCustomerSession(customerToken, (token) => startPayment(cartId, body, currentLanguage(), token))
        : startPayment(cartId, body, currentLanguage()),
    onSuccess: ({ paymentId, accessToken }) => paymentTokenStore.write(paymentId, accessToken),
  })
}
