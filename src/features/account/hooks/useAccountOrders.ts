import { skipToken, useQuery, type QueryKey } from '@tanstack/react-query'
import { useCustomerSession, withCustomerSession } from '@/features/auth'
import { getAccountOrders } from '../api/accountApi'
import type { AccountOrderListParams } from '../types/account'
import { accountKeys } from './accountKeys'

const SCOPE_INDEX = 1

/** Keeps the previous page on screen while the next one loads, but only within the same customer session. */
const keepPageOfSameSession =
  (queryKey: QueryKey) =>
  <T>(previousData: T | undefined, previousQuery: { queryKey: QueryKey } | undefined): T | undefined =>
    previousQuery && previousQuery.queryKey[SCOPE_INDEX] === queryKey[SCOPE_INDEX] ? previousData : undefined

/** One page of the customer's orders; while another page loads, the previous one stays on screen. */
export function useAccountOrders(params: AccountOrderListParams) {
  const accessToken = useCustomerSession()?.accessToken ?? null
  const queryKey = accountKeys.list(accessToken, params)
  return useQuery({
    queryKey,
    queryFn: accessToken ? () => withCustomerSession(accessToken, (token) => getAccountOrders(params, token)) : skipToken,
    placeholderData: keepPageOfSameSession(queryKey),
  })
}
