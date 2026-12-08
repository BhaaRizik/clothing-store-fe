import { z } from 'zod'
import { FULFILLMENT_METHODS, FULFILLMENT_STATUSES } from '../types/adminOrder'

// Admin order responses are checked before they are shown: the status controls depend on them.

const moneySchema = z.object({
  amount: z.string(),
  currency: z.string(),
})

const fulfillmentStatusSchema = z.enum(FULFILLMENT_STATUSES)
const fulfillmentMethodSchema = z.enum(FULFILLMENT_METHODS)

/** Payment status is an open set (only PAID today); unknown values are shown as sent. */
const paymentStatusSchema = z.string().min(1)

export const adminOrderSummarySchema = z.object({
  orderNumber: z.string().min(1),
  createdAt: z.string(),
  contactName: z.string(),
  fulfillmentMethod: fulfillmentMethodSchema,
  itemCount: z.number().int().nonnegative(),
  total: moneySchema,
  paymentStatus: paymentStatusSchema,
  fulfillmentStatus: fulfillmentStatusSchema,
})

export const adminOrderPageSchema = z.object({
  items: z.array(adminOrderSummarySchema),
  page: z.number().int().nonnegative(),
  size: z.number().int().positive(),
  totalItems: z.number().int().nonnegative(),
  totalPages: z.number().int().nonnegative(),
})

const imageSchema = z.object({
  url: z.string().nullable(),
  alt: z.string().nullable().optional(),
})

const colorSchema = z.object({
  code: z.string(),
  name: z.string(),
  hexCode: z.string().nullable().optional(),
})

export const adminOrderItemSchema = z.object({
  variantId: z.string(),
  productId: z.string(),
  productSlug: z.string().nullable(),
  productName: z.string().nullable(),
  sku: z.string().nullable(),
  image: imageSchema.nullable(),
  size: z.string().nullable(),
  color: colorSchema.nullable(),
  quantity: z.number().int().positive(),
  unitPrice: moneySchema,
  lineTotal: moneySchema,
})

const addressSchema = z.object({
  city: z.string(),
  street: z.string(),
  houseNumber: z.string(),
  apartment: z.string().nullable().optional(),
  postalCode: z.string().nullable().optional(),
  notes: z.string().nullable().optional(),
})

export const adminOrderDetailsSchema = z.object({
  orderNumber: z.string().min(1),
  createdAt: z.string(),
  updatedAt: z.string(),
  version: z.number().int(),
  contact: z.object({
    fullName: z.string(),
    email: z.string(),
    phone: z.string(),
  }),
  fulfillment: z.object({
    method: fulfillmentMethodSchema,
    address: addressSchema.nullable(),
    pickupInstructions: z.string().nullable(),
  }),
  items: z.array(adminOrderItemSchema),
  subtotal: moneySchema,
  discountTotal: moneySchema,
  deliveryFee: moneySchema,
  total: moneySchema,
  paymentStatus: paymentStatusSchema,
  fulfillmentStatus: fulfillmentStatusSchema,
  payment: z.object({
    provider: z.string(),
    providerPaymentId: z.string().nullable(),
  }),
  allowedNextStatuses: z.array(fulfillmentStatusSchema),
})
