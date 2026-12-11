import { skipToken, useQuery } from '@tanstack/react-query'
import { useCustomerSession, withCustomerSession } from '@/features/auth'
import { keepAcrossLanguageSwitch } from '@/shared/i18n/localizedQuery'
import { useLanguage } from '@/shared/i18n/useLanguage'
import { getAccountOrder } from '../api/accountApi'
import { accountKeys } from './accountKeys'

/** One of the signed-in customer's orders, in the current language. */
export function useAccountOrder(orderNumber: string) {
  const accessToken = useCustomerSession()?.accessToken ?? null
  const { language } = useLanguage()
  const queryKey = accountKeys.detail(accessToken, orderNumber, language)
  return useQuery({
    queryKey,
    queryFn: accessToken
      ? () => withCustomerSession(accessToken, (token) => getAccountOrder(orderNumber, token, language))
      : skipToken,
    // Only the same order of the same session (the key without its language) is kept while the language changes.
    placeholderData: keepAcrossLanguageSwitch(queryKey),
  })
}
