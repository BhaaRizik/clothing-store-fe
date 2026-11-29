import type { ProductListParams } from '@/features/catalog'
import type { Language } from '@/shared/i18n/language'

/** Promotion and product text is localized, so every key ends with the content language. */
export const homeKeys = {
  all: ['home'] as const,
  promotions: (language: Language) => [...homeKeys.all, 'promotions', language] as const,
  featuredProducts: (params: ProductListParams, language: Language) =>
    [...homeKeys.all, 'featured-products', params, language] as const,
}
