import type { z } from 'zod'
import type {
  adminOrderDetailsSchema,
  adminOrderItemSchema,
  adminOrderPageSchema,
  adminOrderSummarySchema,
} from '../schemas/adminOrderSchemas'

export const FULFILLMENT_STATUSES = ['NEW', 'PROCESSING', 'SHIPPED', 'DELIVERED', 'READY_FOR_PICKUP', 'PICKED_UP'] as const

export type FulfillmentStatus = (typeof FULFILLMENT_STATUSES)[number]

export const FULFILLMENT_METHODS = ['DELIVERY', 'PICKUP'] as const

export type FulfillmentMethod = (typeof FULFILLMENT_METHODS)[number]

/** Payment statuses the UI has a label for; the backend may add more, which are shown as sent. */
export const KNOWN_PAYMENT_STATUSES = ['PAID'] as const

export type KnownPaymentStatus = (typeof KNOWN_PAYMENT_STATUSES)[number]

export const ORDER_SORTS = ['newest', 'oldest', 'total_desc', 'total_asc'] as const

export type OrderSort = (typeof ORDER_SORTS)[number]

export const DEFAULT_ORDER_SORT: OrderSort = 'newest'

/** Item of `GET /admin/orders`. */
export type AdminOrderSummary = z.output<typeof adminOrderSummarySchema>

export type AdminOrderPage = z.output<typeof adminOrderPageSchema>

/** `GET /admin/orders/{orderNumber}` and `PATCH …/fulfillment-status` 200 response. */
export type AdminOrderDetails = z.output<typeof adminOrderDetailsSchema>

export type AdminOrderItem = z.output<typeof adminOrderItemSchema>

/** Query parameters of `GET /admin/orders`. `page` is zero-based; dates are ISO-8601 instants (from inclusive, to exclusive). */
export type AdminOrderListParams = {
  page: number
  size: number
  sort: OrderSort
  fulfillmentStatus?: FulfillmentStatus
  fulfillmentMethod?: FulfillmentMethod
  orderNumber?: string
  createdFrom?: string
  createdTo?: string
}

export type UpdateFulfillmentStatusRequest = {
  status: FulfillmentStatus
  /** The order version the admin saw; a stale version is rejected with 409 ORDER_CONFLICT. */
  version: number
}
