import { adminKeys } from '@/features/admin'
import type { Language } from '@/shared/i18n/language'
import type { AdminProductListParams } from '../types/adminCatalog'

/**
 * Admin catalog queries live under the admin keys, so signing out (or a rejected session) removes them too.
 * The product list holds localized names, so its keys end with the content language; categories and product
 * details carry every language at once.
 */
export const adminCatalogKeys = {
  all: [...adminKeys.all, 'catalog'] as const,
  categories: () => [...adminCatalogKeys.all, 'categories'] as const,
  products: () => [...adminCatalogKeys.all, 'products'] as const,
  productLists: () => [...adminCatalogKeys.products(), 'list'] as const,
  productList: (params: AdminProductListParams, language: Language) =>
    [...adminCatalogKeys.productLists(), params, language] as const,
  product: (id: string) => [...adminCatalogKeys.products(), 'detail', id] as const,
}
