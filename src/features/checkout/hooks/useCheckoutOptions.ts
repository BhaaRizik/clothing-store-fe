import { useQuery } from '@tanstack/react-query'
import { keepAcrossLanguageSwitch } from '@/shared/i18n/localizedQuery'
import { useLanguage } from '@/shared/i18n/useLanguage'
import { getCheckoutOptions } from '../api/checkoutApi'
import { checkoutKeys } from './checkoutKeys'

export function useCheckoutOptions() {
  const { language } = useLanguage()
  const queryKey = checkoutKeys.options(language)
  return useQuery({
    queryKey,
    queryFn: ({ queryKey: [, , language] }) => getCheckoutOptions(language),
    placeholderData: keepAcrossLanguageSwitch(queryKey),
  })
}
