import { keepPreviousData, skipToken, useQuery } from '@tanstack/react-query'
import { useAdminSession, withAdminSession } from '@/features/admin'
import { useLanguage } from '@/shared/i18n/useLanguage'
import { getAdminProducts } from '../api/adminCatalogApi'
import type { AdminProductListParams } from '../types/adminCatalog'
import { adminCatalogKeys } from './adminCatalogKeys'

/** One page of products in the current language. While another page or filter loads, the previous result stays. */
export function useAdminProducts(params: AdminProductListParams) {
  const accessToken = useAdminSession()?.accessToken ?? null
  const { language } = useLanguage()
  return useQuery({
    queryKey: adminCatalogKeys.productList(params, language),
    queryFn: accessToken
      ? ({ queryKey: [, , , , keyParams, keyLanguage] }) =>
          withAdminSession(accessToken, (token) => getAdminProducts(keyParams, token, keyLanguage))
      : skipToken,
    placeholderData: keepPreviousData,
  })
}
