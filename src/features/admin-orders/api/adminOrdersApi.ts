import { withBearer } from '@/features/admin'
import { contentLanguageHeaders } from '@/shared/api/contentLanguage'
import { httpClient } from '@/shared/api/httpClient'
import type { Language } from '@/shared/i18n/language'
import { adminOrderDetailsSchema, adminOrderPageSchema } from '../schemas/adminOrderSchemas'
import type {
  AdminOrderDetails,
  AdminOrderListParams,
  AdminOrderPage,
  UpdateFulfillmentStatusRequest,
} from '../types/adminOrder'

const orderPath = (orderNumber: string) => `/admin/orders/${encodeURIComponent(orderNumber)}`

const withAdminLanguage = (accessToken: string, language: Language) => {
  const { headers } = withBearer(accessToken)
  return { headers: { ...headers, ...contentLanguageHeaders(language) } }
}

/** Rejects with 400 VALIDATION_ERROR (invalid parameters), 401 AUTHENTICATION_REQUIRED or 403 ACCESS_DENIED. */
export async function getAdminOrders(params: AdminOrderListParams, accessToken: string): Promise<AdminOrderPage> {
  const { data } = await httpClient.get<unknown>('/admin/orders', { ...withBearer(accessToken), params })
  return adminOrderPageSchema.parse(data)
}

/** Item names, colors and alt text come back in `language`. Rejects with 404 ORDER_NOT_FOUND, 400, 401 or 403. */
export async function getAdminOrder(orderNumber: string, accessToken: string, language: Language): Promise<AdminOrderDetails> {
  const { data } = await httpClient.get<unknown>(orderPath(orderNumber), withAdminLanguage(accessToken, language))
  return adminOrderDetailsSchema.parse(data)
}

/**
 * Moves the order to `status`, if the backend allows it from the order's `version`. Rejects with
 * 409 ORDER_STATUS_TRANSITION_NOT_ALLOWED, 409 ORDER_CONFLICT (stale version), 404, 400, 401 or 403.
 */
export async function updateFulfillmentStatus(
  orderNumber: string,
  body: UpdateFulfillmentStatusRequest,
  accessToken: string,
  language: Language,
): Promise<AdminOrderDetails> {
  const { data } = await httpClient.patch<unknown>(
    `${orderPath(orderNumber)}/fulfillment-status`,
    body,
    withAdminLanguage(accessToken, language),
  )
  return adminOrderDetailsSchema.parse(data)
}
