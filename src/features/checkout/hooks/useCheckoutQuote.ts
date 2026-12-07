import { skipToken, useQuery } from '@tanstack/react-query'
import { keepAcrossLanguageSwitch } from '@/shared/i18n/localizedQuery'
import { useLanguage } from '@/shared/i18n/useLanguage'
import { getCheckoutQuote } from '../api/checkoutApi'
import type { FulfillmentMethod } from '../types/checkout'
import { checkoutKeys } from './checkoutKeys'

/**
 * The backend's quote for the cart and the chosen fulfillment method (none is requested before one is chosen).
 * Always revalidated (stock and prices change), and a quote of another method is never shown as a placeholder.
 */
export function useCheckoutQuote(cartId: string | null, method: FulfillmentMethod | null) {
  const { language } = useLanguage()
  const queryKey = checkoutKeys.quote(cartId, method, language)
  return useQuery({
    queryKey,
    queryFn:
      cartId && method
        ? ({ queryKey: [, , , , language] }) => getCheckoutQuote(cartId, { fulfillmentMethod: method }, language)
        : skipToken,
    placeholderData: keepAcrossLanguageSwitch(queryKey),
    staleTime: 0,
  })
}
