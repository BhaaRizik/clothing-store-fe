import { skipToken, useQuery } from '@tanstack/react-query'
import { useAdminSession, withAdminSession } from '@/features/admin'
import { getAdminCategories } from '../api/adminCatalogApi'
import { adminCatalogKeys } from './adminCatalogKeys'

/** Every category, active or not, with its names in all languages (used by the category page and product forms). */
export function useAdminCategories() {
  const accessToken = useAdminSession()?.accessToken ?? null
  return useQuery({
    queryKey: adminCatalogKeys.categories(),
    queryFn: accessToken ? () => withAdminSession(accessToken, getAdminCategories) : skipToken,
  })
}
