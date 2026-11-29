import { contentLanguageHeaders } from '@/shared/api/contentLanguage'
import { httpClient } from '@/shared/api/httpClient'
import type { Language } from '@/shared/i18n/language'
import type { PromotionResponse } from '../types/promotion'

/** Resolves with `[]` when no promotion is currently active. */
export async function getPromotions(language: Language): Promise<PromotionResponse[]> {
  const { data } = await httpClient.get<PromotionResponse[]>('/promotions', { headers: contentLanguageHeaders(language) })
  return data
}
