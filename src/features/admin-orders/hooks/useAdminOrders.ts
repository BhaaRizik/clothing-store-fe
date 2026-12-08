import { keepPreviousData, skipToken, useQuery } from '@tanstack/react-query'
import { useAdminSession, withAdminSession } from '@/features/admin'
import { getAdminOrders } from '../api/adminOrdersApi'
import type { AdminOrderListParams } from '../types/adminOrder'
import { adminOrderKeys } from './adminOrderKeys'

/** One page of orders. While another page or filter loads, the previous result stays on screen (`isPlaceholderData`). */
export function useAdminOrders(params: AdminOrderListParams) {
  const accessToken = useAdminSession()?.accessToken ?? null
  return useQuery({
    queryKey: adminOrderKeys.list(params),
    queryFn: accessToken
      ? ({ queryKey: [, , , keyParams] }) => withAdminSession(accessToken, (token) => getAdminOrders(keyParams, token))
      : skipToken,
    placeholderData: keepPreviousData,
  })
}
