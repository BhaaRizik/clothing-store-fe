import { contentLanguageHeaders } from '@/shared/api/contentLanguage'
import { httpClient } from '@/shared/api/httpClient'
import type { Language } from '@/shared/i18n/language'
import type { OrderResponse } from '../types/order'

export const ORDER_TOKEN_HEADER = 'X-Order-Token'

/** Rejects with 404 ORDER_NOT_FOUND for an unknown order or a wrong token. */
export async function getOrder(orderNumber: string, accessToken: string, language: Language): Promise<OrderResponse> {
  const { data } = await httpClient.get<OrderResponse>(`/orders/${encodeURIComponent(orderNumber)}`, {
    headers: { [ORDER_TOKEN_HEADER]: accessToken, ...contentLanguageHeaders(language) },
  })
  return data
}
