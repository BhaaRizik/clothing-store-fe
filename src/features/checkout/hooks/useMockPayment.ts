import { useMutation, useQuery } from '@tanstack/react-query'
import { completeMockPayment, getMockPayment } from '../api/checkoutApi'
import type { MockPaymentOutcome } from '../types/checkout'
import { checkoutKeys } from './checkoutKeys'

export function useMockPayment(providerPaymentId: string) {
  return useQuery({
    queryKey: checkoutKeys.mockPayment(providerPaymentId),
    queryFn: () => getMockPayment(providerPaymentId),
    staleTime: 0,
  })
}

export function useCompleteMockPayment(providerPaymentId: string) {
  return useMutation({
    mutationFn: (outcome: MockPaymentOutcome) => completeMockPayment(providerPaymentId, outcome),
  })
}
