import { skipToken, useQuery } from '@tanstack/react-query'
import { useAdminSession, withAdminSession } from '@/features/admin'
import { keepAcrossLanguageSwitch } from '@/shared/i18n/localizedQuery'
import { useLanguage } from '@/shared/i18n/useLanguage'
import { getAdminOrder } from '../api/adminOrdersApi'
import { adminOrderKeys } from './adminOrderKeys'

/** The order's details in the current language. */
export function useAdminOrder(orderNumber: string) {
  const accessToken = useAdminSession()?.accessToken ?? null
  const { language } = useLanguage()
  const queryKey = adminOrderKeys.detail(orderNumber, language)
  return useQuery({
    queryKey,
    queryFn: accessToken
      ? ({ queryKey: [, , , , language] }) =>
          withAdminSession(accessToken, (token) => getAdminOrder(orderNumber, token, language))
      : skipToken,
    placeholderData: keepAcrossLanguageSwitch(queryKey),
  })
}
