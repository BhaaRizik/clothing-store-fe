import { describe, expect, it } from 'vitest'
import { cartKeys } from '@/features/cart/hooks/cartKeys'
import { catalogKeys } from '@/features/catalog/hooks/catalogKeys'
import { categoryKeys } from '@/features/categories/hooks/categoryKeys'
import { homeKeys } from '@/features/home/hooks/homeKeys'
import { productDetailsKeys } from '@/features/product-details/hooks/useProductDetails'
import { SUPPORTED_LANGUAGES, type Language } from '@/shared/i18n/language'

/** Every query of localized backend content, built for one language. */
const localizedKeys = (language: Language) => [
  categoryKeys.list(language),
  categoryKeys.detail('women', language),
  catalogKeys.infiniteList({ category: 'women', size: 20, sort: 'name' }, language),
  catalogKeys.filterOptions({ category: 'women', q: 'shirt' }, language),
  productDetailsKeys.detail('linen-shirt', language),
  homeKeys.promotions(language),
  homeKeys.featuredProducts({ featured: true, page: 0, size: 8, sort: 'newest' }, language),
  cartKeys.detail('cart-1', language),
]

describe('localized query keys', () => {
  it.each(SUPPORTED_LANGUAGES)('end with the content language (%s)', (language) => {
    for (const key of localizedKeys(language)) expect(key.at(-1)).toBe(language)
  })

  it('differ per language, so each language is cached separately', () => {
    const [he, en, ar] = SUPPORTED_LANGUAGES.map((language) => localizedKeys(language).map((key) => JSON.stringify(key)))
    he?.forEach((key, index) => {
      expect(key).not.toBe(en?.[index])
      expect(key).not.toBe(ar?.[index])
    })
  })

  it('keep a language-agnostic prefix per cart for cancelling and invalidating every language', () => {
    for (const language of SUPPORTED_LANGUAGES) {
      expect(cartKeys.detail('cart-1', language).slice(0, -1)).toEqual(cartKeys.byId('cart-1'))
    }
    expect(cartKeys.byId('cart-1').slice(0, 1)).toEqual(cartKeys.all)
  })
})
