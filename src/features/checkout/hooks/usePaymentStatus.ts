import { skipToken, useQuery } from '@tanstack/react-query'
import { getPaymentStatus } from '../api/checkoutApi'
import type { PaymentStatusResponse } from '../types/checkout'
import { checkoutKeys } from './checkoutKeys'

export const PAYMENT_POLL_INTERVAL_MS = 1_500

/** A final answer: any non-pending status, but success only once the order can be opened. */
export const isFinalPaymentStatus = (payment: PaymentStatusResponse | undefined): boolean =>
  payment !== undefined &&
  payment.status !== 'PENDING' &&
  (payment.status !== 'SUCCEEDED' || (payment.orderNumber !== null && payment.orderAccessToken !== null))

/** The payment's status, polled while `polling` and until it is final. */
export function usePaymentStatus(paymentId: string, accessToken: string | null, polling: boolean) {
  return useQuery({
    queryKey: checkoutKeys.payment(paymentId),
    queryFn: accessToken ? () => getPaymentStatus(paymentId, accessToken) : skipToken,
    staleTime: 0,
    refetchInterval: (query) => (polling && !isFinalPaymentStatus(query.state.data) ? PAYMENT_POLL_INTERVAL_MS : false),
  })
}
