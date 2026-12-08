import { useMutation, useQueryClient } from '@tanstack/react-query'
import { useAdminSession, withAdminSession } from '@/features/admin'
import { isApiError } from '@/shared/api/apiError'
import { isOutcomeUnknown } from '@/shared/api/errorCopy'
import { useLanguage } from '@/shared/i18n/useLanguage'
import { updateFulfillmentStatus } from '../api/adminOrdersApi'
import type { UpdateFulfillmentStatusRequest } from '../types/adminOrder'
import { adminOrderKeys } from './adminOrderKeys'

/** The order changed on the server (another admin, or a status that is no longer allowed): reload it. */
export const isStaleOrderError = (error: unknown): boolean =>
  isApiError(error) &&
  error.status === 409 &&
  (error.code === 'ORDER_CONFLICT' || error.code === 'ORDER_STATUS_TRANSITION_NOT_ALLOWED')

/**
 * Not optimistic: the order shows its last server-confirmed status until the backend answers. On success the
 * response replaces the cached details and the lists are refetched; when the order changed meanwhile (409) or the
 * outcome is unknown (network, 5xx), the details are reloaded.
 */
export function useUpdateFulfillmentStatus(orderNumber: string) {
  const queryClient = useQueryClient()
  const accessToken = useAdminSession()?.accessToken ?? null
  const { language } = useLanguage()

  return useMutation({
    mutationFn: (body: UpdateFulfillmentStatusRequest) => {
      if (!accessToken) return Promise.reject(new Error('No admin session'))
      return withAdminSession(accessToken, (token) => updateFulfillmentStatus(orderNumber, body, token, language))
    },
    // Refetches are not awaited, so the outcome is shown as soon as the backend answers.
    onSuccess: (order) => {
      queryClient.setQueryData(adminOrderKeys.detail(orderNumber, language), order)
      // Other languages' copies hold the old status.
      void queryClient.invalidateQueries({
        queryKey: adminOrderKeys.detailAnyLanguage(orderNumber),
        predicate: (query) => query.queryKey.at(-1) !== language,
      })
      void queryClient.invalidateQueries({ queryKey: adminOrderKeys.lists() })
    },
    onError: (error) => {
      if (!isStaleOrderError(error) && !isOutcomeUnknown(error)) return
      void queryClient.invalidateQueries({ queryKey: adminOrderKeys.detailAnyLanguage(orderNumber) })
      void queryClient.invalidateQueries({ queryKey: adminOrderKeys.lists() })
    },
  })
}
