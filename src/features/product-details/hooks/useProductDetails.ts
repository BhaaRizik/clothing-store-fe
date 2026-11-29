import { useQuery } from '@tanstack/react-query'
import type { Language } from '@/shared/i18n/language'
import { keepAcrossLanguageSwitch } from '@/shared/i18n/localizedQuery'
import { useLanguage } from '@/shared/i18n/useLanguage'
import { getProductDetails } from '../api/productDetailsApi'

/** Product text (name, description, alt text, color names) is localized, so keys end with the content language. */
export const productDetailsKeys = {
  all: ['product-details'] as const,
  detail: (slug: string, language: Language) => [...productDetailsKeys.all, slug, language] as const,
}

export function useProductDetails(slug: string) {
  const { language } = useLanguage()
  const queryKey = productDetailsKeys.detail(slug, language)
  return useQuery({
    queryKey,
    queryFn: ({ queryKey: [, keySlug, language] }) => getProductDetails(keySlug, language),
    // Keeps the view (and the selected color/size) mounted while the new language loads.
    placeholderData: keepAcrossLanguageSwitch(queryKey),
    enabled: slug.length > 0,
    // Variant availability must reflect current stock: refetch on every mount and on window focus.
    staleTime: 0,
    refetchOnWindowFocus: true,
  })
}
