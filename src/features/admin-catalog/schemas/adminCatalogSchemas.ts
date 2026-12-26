import { z } from 'zod'

// Admin catalog responses are checked before they are shown: the forms and status controls depend on them.

/**
 * A text per content language as the admin API sends it (`{ he, en, ar }`). A missing or null language becomes an
 * empty string, so forms always have the three values.
 */
export const localizedMapSchema = z
  .object({
    he: z.string().nullish(),
    en: z.string().nullish(),
    ar: z.string().nullish(),
  })
  .nullish()
  .transform((value) => ({ he: value?.he ?? '', en: value?.en ?? '', ar: value?.ar ?? '' }))

export const adminCategorySchema = z.object({
  id: z.string().min(1),
  slug: z.string().min(1),
  name: localizedMapSchema,
  description: localizedMapSchema,
  imageUrl: z.string().nullish().transform((value) => value ?? null),
  displayOrder: z.number().int(),
  active: z.boolean(),
  productCount: z.number().int().nonnegative(),
  activeProductCount: z.number().int().nonnegative(),
  createdAt: z.string(),
  updatedAt: z.string(),
})

export const adminCategoryListSchema = z.array(adminCategorySchema)

const moneySchema = z.object({
  amount: z.string(),
  currency: z.string(),
})

export const adminProductSummarySchema = z.object({
  id: z.string().min(1),
  slug: z.string().min(1),
  name: z.string(),
  categoryId: z.string(),
  categoryName: z.string().nullish().transform((value) => value ?? null),
  basePrice: moneySchema,
  salePrice: moneySchema.nullish().transform((value) => value ?? null),
  active: z.boolean(),
  featured: z.boolean(),
  variantCount: z.number().int().nonnegative(),
  totalStock: z.number().int().nonnegative(),
  updatedAt: z.string(),
})

export const adminProductPageSchema = z.object({
  items: z.array(adminProductSummarySchema),
  page: z.number().int().nonnegative(),
  size: z.number().int().positive(),
  totalItems: z.number().int().nonnegative(),
  totalPages: z.number().int().nonnegative(),
})

export const adminProductImageSchema = z.object({
  url: z.string(),
  alt: localizedMapSchema,
  color: z.string().nullish().transform((value) => value ?? null),
})

export const adminVariantSchema = z.object({
  id: z.string().min(1),
  sku: z.string(),
  size: z.string().nullish().transform((value) => value ?? null),
  color: z.object({
    code: z.string(),
    name: localizedMapSchema,
    hexCode: z.string().nullish().transform((value) => value ?? null),
  }),
  stockQuantity: z.number().int().nonnegative(),
  active: z.boolean(),
  displayOrder: z.number().int(),
  updatedAt: z.string(),
})

export const adminProductDetailsSchema = z.object({
  id: z.string().min(1),
  slug: z.string().min(1),
  name: localizedMapSchema,
  description: localizedMapSchema,
  categoryId: z.string(),
  brand: z.string().nullish().transform((value) => value ?? null),
  images: z.array(adminProductImageSchema),
  basePrice: moneySchema,
  salePrice: moneySchema.nullish().transform((value) => value ?? null),
  active: z.boolean(),
  featured: z.boolean(),
  createdAt: z.string(),
  updatedAt: z.string(),
  variants: z.array(adminVariantSchema),
})

/** The part of a create response the UI needs: where the new product lives. */
export const createdResourceSchema = z.object({ id: z.string().min(1) })
