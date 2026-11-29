import { useQuery } from '@tanstack/react-query'
import { keepAcrossLanguageSwitch } from '@/shared/i18n/localizedQuery'
import { useLanguage } from '@/shared/i18n/useLanguage'
import { getPromotions } from '../api/promotionApi'
import type { PromotionResponse } from '../types/promotion'
import { homeKeys } from './homeKeys'

export function usePromotions() {
  const { language } = useLanguage()
  const queryKey = homeKeys.promotions(language)
  return useQuery({
    queryKey,
    queryFn: ({ queryKey: [, , language] }) => getPromotions(language),
    placeholderData: keepAcrossLanguageSwitch(queryKey),
    staleTime: 5 * 60_000,
    // Promotions are optional: an unexpected body (e.g. an HTML fallback page) must not break the homepage.
    select: (data: unknown): PromotionResponse[] => (Array.isArray(data) ? data : []),
  })
}
