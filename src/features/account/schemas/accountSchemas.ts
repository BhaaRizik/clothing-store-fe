import { z } from 'zod'

const moneySchema = z.object({
  amount: z.string(),
  currency: z.string(),
})

/** Statuses are open sets for display: a value the UI has no label for yet is shown as sent. */
const statusSchema = z.string().min(1)

export const accountOrderSummarySchema = z.object({
  orderNumber: z.string().min(1),
  createdAt: z.string(),
  total: moneySchema,
  itemCount: z.number().int().nonnegative(),
  paymentStatus: statusSchema,
  fulfillmentStatus: statusSchema,
})

export const accountOrderPageSchema = z.object({
  items: z.array(accountOrderSummarySchema),
  page: z.number().int().nonnegative(),
  size: z.number().int().positive(),
  totalItems: z.number().int().nonnegative(),
  totalPages: z.number().int().nonnegative(),
})
