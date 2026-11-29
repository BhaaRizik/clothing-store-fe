import { describe, expect, it } from 'vitest'
import { keepAcrossLanguageSwitch } from './localizedQuery'

const previous = { name: 'Linen Shirt' }

describe('keepAcrossLanguageSwitch', () => {
  it('keeps the previous data while the same content loads in another language', () => {
    const placeholder = keepAcrossLanguageSwitch(['product-details', 'linen-shirt', 'he'])

    expect(placeholder(previous, { queryKey: ['product-details', 'linen-shirt', 'en'] })).toBe(previous)
  })

  it('compares structured key parts by value', () => {
    const placeholder = keepAcrossLanguageSwitch(['products', 'list', 'infinite', { category: 'men', size: 20 }, 'ar'])

    expect(placeholder(previous, { queryKey: ['products', 'list', 'infinite', { category: 'men', size: 20 }, 'en'] })).toBe(previous)
    expect(placeholder(previous, { queryKey: ['products', 'list', 'infinite', { category: 'women', size: 20 }, 'en'] })).toBeUndefined()
  })

  it('never shows the data of other content as a placeholder', () => {
    const placeholder = keepAcrossLanguageSwitch(['product-details', 'cotton-shirt', 'en'])

    expect(placeholder(previous, { queryKey: ['product-details', 'linen-shirt', 'en'] })).toBeUndefined()
    expect(placeholder(previous, { queryKey: ['product-details', 'linen-shirt', 'he'] })).toBeUndefined()
    expect(placeholder(undefined, undefined)).toBeUndefined()
  })
})
