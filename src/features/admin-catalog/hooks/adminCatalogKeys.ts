import { adminKeys } from '@/features/admin'

/** Admin catalog queries live under the admin keys, so signing out (or a rejected session) removes them too. */
export const adminCatalogKeys = {
  all: [...adminKeys.all, 'catalog'] as const,
  categories: () => [...adminCatalogKeys.all, 'categories'] as const,
}
