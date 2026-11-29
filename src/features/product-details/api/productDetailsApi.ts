import { contentLanguageHeaders } from '@/shared/api/contentLanguage'
import { httpClient } from '@/shared/api/httpClient'
import type { Language } from '@/shared/i18n/language'
import type { ProductDetailsResponse } from '../types/productDetails'

/** Rejects with ApiError 404 / PRODUCT_NOT_FOUND for unknown or inactive slugs. */
export async function getProductDetails(slug: string, language: Language): Promise<ProductDetailsResponse> {
  const { data } = await httpClient.get<ProductDetailsResponse>(`/products/${encodeURIComponent(slug)}`, {
    headers: contentLanguageHeaders(language),
  })
  return data
}
