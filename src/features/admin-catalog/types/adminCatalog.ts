import type { z } from 'zod'
import type { Language } from '@/shared/i18n/language'
import type { adminCategorySchema } from '../schemas/adminCatalogSchemas'

/** A text in each content language; an empty string means "not translated". */
export type LocalizedText = Record<Language, string>

/** Item of `GET /admin/categories`, also the 200/201 response of the category writes. */
export type AdminCategory = z.output<typeof adminCategorySchema>

/** `POST /admin/categories`. `description` holds only the languages that have a text. */
export type CreateCategoryRequest = {
  slug: string
  name: LocalizedText
  description: Partial<LocalizedText>
  imageUrl: string | null
  displayOrder: number
  active: boolean
}

/** `PUT /admin/categories/{id}`: the slug and the status are not changed here. */
export type UpdateCategoryRequest = Omit<CreateCategoryRequest, 'slug' | 'active'>
