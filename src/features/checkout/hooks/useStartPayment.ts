import { useMutation } from '@tanstack/react-query'
import { currentLanguage } from '@/shared/i18n/i18n'
import { startPayment } from '../api/checkoutApi'
import type { StartPaymentRequest } from '../types/checkout'
import { paymentTokenStore } from '../utils/paymentTokenStorage'

type StartPaymentVariables = {
  cartId: string
  body: StartPaymentRequest
}

/** Starts the payment and keeps its access token for this tab, so its status can be read on return. */
export function useStartPayment() {
  return useMutation({
    mutationFn: ({ cartId, body }: StartPaymentVariables) => startPayment(cartId, body, currentLanguage()),
    onSuccess: ({ paymentId, accessToken }) => paymentTokenStore.write(paymentId, accessToken),
  })
}
