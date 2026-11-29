import { contentLanguageHeaders } from '@/shared/api/contentLanguage'
import { httpClient } from '@/shared/api/httpClient'
import type { Language } from '@/shared/i18n/language'
import type { CategoryResponse } from '../types/category'

export async function getCategories(language: Language): Promise<CategoryResponse[]> {
  const { data } = await httpClient.get<CategoryResponse[]>('/categories', { headers: contentLanguageHeaders(language) })
  return data
}

/** Rejects with ApiError 404 / CATEGORY_NOT_FOUND for unknown or inactive slugs. */
export async function getCategory(slug: string, language: Language): Promise<CategoryResponse> {
  const { data } = await httpClient.get<CategoryResponse>(`/categories/${encodeURIComponent(slug)}`, {
    headers: contentLanguageHeaders(language),
  })
  return data
}
