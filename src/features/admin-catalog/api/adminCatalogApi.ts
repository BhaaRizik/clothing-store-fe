import { withBearer } from '@/features/admin'
import { contentLanguageHeaders } from '@/shared/api/contentLanguage'
import { httpClient } from '@/shared/api/httpClient'
import type { Language } from '@/shared/i18n/language'
import type { ProductFormValues } from '../schemas/productFormSchema'
import type { VariantFormValues } from '../schemas/variantFormSchema'
import {
  adminCategoryListSchema,
  adminProductDetailsSchema,
  adminProductPageSchema,
  createdResourceSchema,
} from '../schemas/adminCatalogSchemas'
import type {
  AdminCategory,
  AdminProductDetails,
  AdminProductListParams,
  AdminProductPage,
  CreateCategoryRequest,
  CreateProductRequest,
  CreateVariantRequest,
  UpdateCategoryRequest,
  UpdateProductRequest,
  UpdateStockRequest,
  UpdateVariantRequest,
} from '../types/adminCatalog'
import { nonEmptyLanguages } from '../utils/localized'

// Every call answers 401 AUTHENTICATION_REQUIRED / 403 ACCESS_DENIED without a valid admin token, and
// 400 VALIDATION_ERROR (with field errors) for an invalid body. Write responses are not relied on: the hooks
// reload what changed, so the screens always show the server's state.

/**
 * A price as the admin API expects it in request bodies: a plain JSON number (`129.9`), not a Money object or a
 * string. Kept here so the request shape of prices is decided in one place. `amount` is a validated decimal with
 * at most 2 decimals, which a double represents closely enough for the backend to read it back exactly.
 */
export const toRequestAmount = (amount: string): number => Number(amount)

const categoryPath = (id: string) => `/admin/categories/${encodeURIComponent(id)}`
const productPath = (id: string) => `/admin/products/${encodeURIComponent(id)}`

const withAdminLanguage = (accessToken: string, language: Language) => {
  const { headers } = withBearer(accessToken)
  return { headers: { ...headers, ...contentLanguageHeaders(language) } }
}

export async function getAdminCategories(accessToken: string): Promise<AdminCategory[]> {
  const { data } = await httpClient.get<unknown>('/admin/categories', withBearer(accessToken))
  return adminCategoryListSchema.parse(data)
}

/** Rejects with 409 CATEGORY_SLUG_EXISTS. */
export async function createCategory(body: CreateCategoryRequest, accessToken: string): Promise<void> {
  await httpClient.post('/admin/categories', body, withBearer(accessToken))
}

/** Rejects with 404 CATEGORY_NOT_FOUND. */
export async function updateCategory(id: string, body: UpdateCategoryRequest, accessToken: string): Promise<void> {
  await httpClient.put(categoryPath(id), body, withBearer(accessToken))
}

/** Rejects with 409 CATEGORY_HAS_ACTIVE_PRODUCTS when deactivating a category that still has active products. */
export async function setCategoryActive(id: string, active: boolean, accessToken: string): Promise<void> {
  await httpClient.patch(`${categoryPath(id)}/status`, { active }, withBearer(accessToken))
}

/** One page of products; names and category names come back in `language`. */
export async function getAdminProducts(
  params: AdminProductListParams,
  accessToken: string,
  language: Language,
): Promise<AdminProductPage> {
  const { data } = await httpClient.get<unknown>('/admin/products', { ...withAdminLanguage(accessToken, language), params })
  return adminProductPageSchema.parse(data)
}

/** Rejects with 404 PRODUCT_NOT_FOUND. */
export async function getAdminProduct(id: string, accessToken: string): Promise<AdminProductDetails> {
  const { data } = await httpClient.get<unknown>(productPath(id), withBearer(accessToken))
  return adminProductDetailsSchema.parse(data)
}

/** Creates an inactive product and returns its id. Rejects with 409 PRODUCT_SLUG_EXISTS or 404 CATEGORY_NOT_FOUND. */
export async function createProduct(body: CreateProductRequest, accessToken: string): Promise<string> {
  const { data } = await httpClient.post<unknown>('/admin/products', body, withBearer(accessToken))
  return createdResourceSchema.parse(data).id
}

/** Rejects with 404 PRODUCT_NOT_FOUND or CATEGORY_NOT_FOUND. */
export async function updateProduct(id: string, body: UpdateProductRequest, accessToken: string): Promise<void> {
  await httpClient.put(productPath(id), body, withBearer(accessToken))
}

/** Rejects with 409 PRODUCT_NOT_ACTIVATABLE (category inactive, or no active variant). */
export async function setProductActive(id: string, active: boolean, accessToken: string): Promise<void> {
  await httpClient.patch(`${productPath(id)}/status`, { active }, withBearer(accessToken))
}

/** The product write body for validated form values (texts trimmed, empty optional values sent as null). */
export function toUpdateProductRequest(values: ProductFormValues): UpdateProductRequest {
  return {
    name: values.name,
    description: nonEmptyLanguages(values.description),
    categoryId: values.categoryId,
    brand: values.brand || null,
    images: values.images.map((image) => ({ url: image.url, alt: nonEmptyLanguages(image.alt), color: image.color || null })),
    basePrice: toRequestAmount(values.basePrice),
    salePrice: values.salePrice ? toRequestAmount(values.salePrice) : null,
    featured: values.featured,
  }
}

const variantPath = (productId: string, variantId: string) =>
  `${productPath(productId)}/variants/${encodeURIComponent(variantId)}`

/** The variant write body for validated form values. */
export function toUpdateVariantRequest(values: VariantFormValues): UpdateVariantRequest {
  return {
    sku: values.sku,
    size: values.size || null,
    color: { code: values.colorCode, name: values.colorName, hexCode: values.hexCode || null },
    displayOrder: values.displayOrder,
  }
}

/** Rejects with 409 VARIANT_ALREADY_EXISTS or SKU_EXISTS, 404 PRODUCT_NOT_FOUND. */
export async function createVariant(productId: string, body: CreateVariantRequest, accessToken: string): Promise<void> {
  await httpClient.post(`${productPath(productId)}/variants`, body, withBearer(accessToken))
}

/** Rejects with 409 VARIANT_ALREADY_EXISTS or SKU_EXISTS, 404 VARIANT_NOT_FOUND. */
export async function updateVariant(
  productId: string,
  variantId: string,
  body: UpdateVariantRequest,
  accessToken: string,
): Promise<void> {
  await httpClient.put(variantPath(productId, variantId), body, withBearer(accessToken))
}

export async function setVariantActive(productId: string, variantId: string, active: boolean, accessToken: string): Promise<void> {
  await httpClient.patch(`${variantPath(productId, variantId)}/status`, { active }, withBearer(accessToken))
}

/** Sets a variant's stock if it is still `expectedStockQuantity`; otherwise rejects with 409 STOCK_CONFLICT. */
export async function updateStock(productId: string, variantId: string, body: UpdateStockRequest, accessToken: string): Promise<void> {
  await httpClient.put(`${variantPath(productId, variantId)}/stock`, body, withBearer(accessToken))
}
