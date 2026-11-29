import type { Language } from '@/shared/i18n/language'

/**
 * Cart lines carry localized product and color names, so a cart is cached per language:
 * `byId` is the language-agnostic prefix of one cart (cancel/invalidate every language), `detail` one language.
 */
export const cartKeys = {
  all: ['cart'] as const,
  byId: (cartId: string | null) => [...cartKeys.all, cartId] as const,
  detail: (cartId: string | null, language: Language) => [...cartKeys.byId(cartId), language] as const,
}
