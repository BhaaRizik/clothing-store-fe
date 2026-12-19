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
