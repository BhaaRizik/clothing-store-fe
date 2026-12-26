import { z } from 'zod'
import type { AdminCategory } from '../types/adminCatalog'
import { MAX_LENGTH, optionalImageUrlSchema, optionalLocalized, requiredLocalized, slugSchema, wholeNumberSchema } from './fieldRules'

/**
 * The category form. When editing, the slug is shown read-only (it cannot change after creation) and `active` is
 * changed with its own control, so both are ignored by the update request.
 */
export const categoryFormSchema = z.object({
  slug: slugSchema,
  name: requiredLocalized(MAX_LENGTH.name),
  description: optionalLocalized(MAX_LENGTH.description),
  imageUrl: optionalImageUrlSchema,
  displayOrder: wholeNumberSchema,
  active: z.boolean(),
})

export type CategoryFormInput = z.input<typeof categoryFormSchema>
export type CategoryFormValues = z.output<typeof categoryFormSchema>

export const EMPTY_CATEGORY_FORM: CategoryFormInput = {
  slug: '',
  name: { he: '', en: '', ar: '' },
  description: { he: '', en: '', ar: '' },
  imageUrl: '',
  displayOrder: '0',
  active: true,
}

export const categoryFormValuesOf = (category: AdminCategory): CategoryFormInput => ({
  slug: category.slug,
  name: category.name,
  description: category.description,
  imageUrl: category.imageUrl ?? '',
  displayOrder: String(category.displayOrder),
  active: category.active,
})
