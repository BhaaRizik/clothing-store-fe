import type { Language } from '@/shared/i18n/language'
import type { ProductListParams } from '../types/product'

/** Product names (and the NAME sort order) are localized, so list keys end with the content language. */
export const catalogKeys = {
  all: ['products'] as const,
  lists: () => [...catalogKeys.all, 'list'] as const,
  infiniteList: (params: Omit<ProductListParams, 'page'>, language: Language) =>
    [...catalogKeys.lists(), 'infinite', params, language] as const,
}
