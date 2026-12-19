import { contentLanguageHeaders } from '@/shared/api/contentLanguage'
import { httpClient } from '@/shared/api/httpClient'
import type { Language } from '@/shared/i18n/language'
import type { PageResponse } from '@/shared/types/page'
import type { ProductCardResponse, ProductFilterOptions, ProductFilterOptionsParams, ProductListParams } from '../types/product'

/** Rejects with ApiError 404 / CATEGORY_NOT_FOUND for an unknown category, 400 / VALIDATION_ERROR for bad params. */
export async function getProducts(params: ProductListParams, language: Language): Promise<PageResponse<ProductCardResponse>> {
  const { data } = await httpClient.get<PageResponse<ProductCardResponse>>('/products', {
    params,
    headers: contentLanguageHeaders(language),
  })
  return data
}

/** Filter options (sizes, localized colors, price range) for a category and/or search. Same errors as `getProducts`. */
export async function getProductFilterOptions(
  params: ProductFilterOptionsParams,
  language: Language,
): Promise<ProductFilterOptions> {
  const { data } = await httpClient.get<ProductFilterOptions>('/products/filters', {
    params,
    headers: contentLanguageHeaders(language),
  })
  return data
}
