import type { z } from 'zod'
import type { Language } from '@/shared/i18n/language'
import type {
  adminCategorySchema,
  adminProductDetailsSchema,
  adminProductImageSchema,
  adminProductPageSchema,
  adminProductSummarySchema,
  adminVariantSchema,
} from '../schemas/adminCatalogSchemas'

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

/** Item of `GET /admin/products`; `name` and `categoryName` are in the requested language. */
export type AdminProductSummary = z.output<typeof adminProductSummarySchema>

export type AdminProductPage = z.output<typeof adminProductPageSchema>

/** `GET /admin/products/{id}`: every language's texts, all images and all variants (active or not). */
export type AdminProductDetails = z.output<typeof adminProductDetailsSchema>

export type AdminProductImage = z.output<typeof adminProductImageSchema>

export type AdminVariant = z.output<typeof adminVariantSchema>

/** Query parameters of `GET /admin/products`. `page` is zero-based. */
export type AdminProductListParams = {
  page: number
  size: number
  q?: string
  categoryId?: string
  active?: boolean
}

/** An image of a product write; `color` ties it to the variants of one color code (null: every color). */
export type ProductImageRequest = {
  url: string
  alt: Partial<LocalizedText>
  color: string | null
}

/**
 * `POST /admin/products` (created inactive). Prices are plain decimal numbers with at most 2 decimals (e.g. 129.9),
 * not Money objects; responses keep the Money shape.
 */
export type CreateProductRequest = {
  slug: string
  name: LocalizedText
  description: Partial<LocalizedText>
  categoryId: string
  brand: string | null
  images: ProductImageRequest[]
  basePrice: number
  salePrice: number | null
  featured: boolean
}

/** `PUT /admin/products/{id}`: everything but the slug. */
export type UpdateProductRequest = Omit<CreateProductRequest, 'slug'>

/** A variant's color: `code` is stable across languages (e.g. `light-blue`) and ties images to the color. */
export type VariantColorRequest = {
  code: string
  name: LocalizedText
  hexCode: string | null
}

/** `POST /admin/products/{id}/variants`. Rejects with 409 VARIANT_ALREADY_EXISTS (same size and color) or SKU_EXISTS. */
export type CreateVariantRequest = {
  sku: string
  size: string | null
  color: VariantColorRequest
  stockQuantity: number
  displayOrder: number
  active: boolean
}

/** `PUT /admin/products/{id}/variants/{variantId}`: stock and status have their own requests. */
export type UpdateVariantRequest = Omit<CreateVariantRequest, 'stockQuantity' | 'active'>

/**
 * `PUT /admin/products/{id}/variants/{variantId}/stock`. `expectedStockQuantity` is the stock the admin saw; when
 * the stock changed meanwhile the backend answers 409 STOCK_CONFLICT instead of overwriting it.
 */
export type UpdateStockRequest = {
  stockQuantity: number
  expectedStockQuantity: number
}
