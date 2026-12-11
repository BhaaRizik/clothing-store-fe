import type { z } from 'zod'
import type { accountOrderPageSchema, accountOrderSummarySchema } from '../schemas/accountSchemas'

/** Item of `GET /account/orders`. */
export type AccountOrderSummary = z.output<typeof accountOrderSummarySchema>

/** `GET /account/orders` 200 response (newest first). */
export type AccountOrderPage = z.output<typeof accountOrderPageSchema>

/** Query parameters of `GET /account/orders`; `page` is zero-based. */
export type AccountOrderListParams = {
  page: number
  size: number
}
