import { skipToken, useQuery } from '@tanstack/react-query'
import { useAdminSession, withAdminSession } from '@/features/admin'
import { getAdminProduct } from '../api/adminCatalogApi'
import { adminCatalogKeys } from './adminCatalogKeys'

/** A product with its texts in every language, its images and all of its variants. */
export function useAdminProduct(id: string) {
  const accessToken = useAdminSession()?.accessToken ?? null
  return useQuery({
    queryKey: adminCatalogKeys.product(id),
    queryFn: accessToken ? () => withAdminSession(accessToken, (token) => getAdminProduct(id, token)) : skipToken,
  })
}
