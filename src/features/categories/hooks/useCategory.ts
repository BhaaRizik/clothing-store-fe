import { useQuery } from '@tanstack/react-query'
import { keepAcrossLanguageSwitch } from '@/shared/i18n/localizedQuery'
import { useLanguage } from '@/shared/i18n/useLanguage'
import { getCategory } from '../api/categoryApi'
import { categoryKeys } from './categoryKeys'

export function useCategory(slug: string) {
  const { language } = useLanguage()
  const queryKey = categoryKeys.detail(slug, language)
  return useQuery({
    queryKey,
    queryFn: ({ queryKey: [, , keySlug, language] }) => getCategory(keySlug, language),
    placeholderData: keepAcrossLanguageSwitch(queryKey),
    enabled: slug.length > 0,
    staleTime: 5 * 60_000,
  })
}
