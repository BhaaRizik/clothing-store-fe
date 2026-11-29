import { useQuery } from '@tanstack/react-query'
import { keepAcrossLanguageSwitch } from '@/shared/i18n/localizedQuery'
import { useLanguage } from '@/shared/i18n/useLanguage'
import { getCategories } from '../api/categoryApi'
import { categoryKeys } from './categoryKeys'

export function useCategories() {
  const { language } = useLanguage()
  const queryKey = categoryKeys.list(language)
  return useQuery({
    queryKey,
    // The language comes from the key, so the cached data always matches its key's language.
    queryFn: ({ queryKey: [, , language] }) => getCategories(language),
    placeholderData: keepAcrossLanguageSwitch(queryKey),
    staleTime: 5 * 60_000,
  })
}
