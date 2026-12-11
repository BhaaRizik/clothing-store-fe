import { customerBearer } from '@/features/auth'
import type { OrderResponse } from '@/features/orders'
import { contentLanguageHeaders } from '@/shared/api/contentLanguage'
import { httpClient } from '@/shared/api/httpClient'
import type { Language } from '@/shared/i18n/language'
import { accountOrderPageSchema } from '../schemas/accountSchemas'
import type { AccountOrderListParams, AccountOrderPage } from '../types/account'

/** The signed-in customer's orders, newest first. Rejects with 400 (invalid parameters) or 401. */
export async function getAccountOrders(params: AccountOrderListParams, accessToken: string): Promise<AccountOrderPage> {
  const { data } = await httpClient.get<unknown>('/account/orders', { headers: customerBearer(accessToken), params })
  return accountOrderPageSchema.parse(data)
}

/**
 * One of the customer's orders; item names, colors and alt text come back in `language`.
 * Rejects with 404 ORDER_NOT_FOUND (also for another customer's order) or 401.
 */
export async function getAccountOrder(orderNumber: string, accessToken: string, language: Language): Promise<OrderResponse> {
  const { data } = await httpClient.get<OrderResponse>(`/account/orders/${encodeURIComponent(orderNumber)}`, {
    headers: { ...customerBearer(accessToken), ...contentLanguageHeaders(language) },
  })
  return data
}
