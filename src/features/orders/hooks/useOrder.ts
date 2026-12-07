import { skipToken, useQuery } from '@tanstack/react-query'
import { keepAcrossLanguageSwitch } from '@/shared/i18n/localizedQuery'
import { useLanguage } from '@/shared/i18n/useLanguage'
import { getOrder } from '../api/orderApi'
import { orderKeys } from './orderKeys'

/** The order, if this tab holds its access token (without one no request is made). */
export function useOrder(orderNumber: string, accessToken: string | null) {
  const { language } = useLanguage()
  const queryKey = orderKeys.detail(orderNumber, language)
  return useQuery({
    queryKey,
    queryFn: accessToken ? ({ queryKey: [, , language] }) => getOrder(orderNumber, accessToken, language) : skipToken,
    placeholderData: keepAcrossLanguageSwitch(queryKey),
  })
}
