import { describe, expect, it } from 'vitest'
import { priceRangeSchema } from '../schemas/discoverySearchSchema'
import {
  activeFilterCount,
  EMPTY_DISCOVERY_SEARCH,
  parseDiscoverySearch,
  toDiscoverySearchParams,
  toFilterOptionsParams,
  toListingCriteria,
  toggleValue,
  withoutFilters,
} from './discoverySearch'
import { productSearchPath } from './productSearchPath'

const parse = (query: string, scope: 'all' | 'category' = 'all') => parseDiscoverySearch(new URLSearchParams(query), scope)

describe('parseDiscoverySearch', () => {
  it('reads every criterion, with repeated sizes and colors', () => {
    expect(
      parse('q=%20linen%20shirt%20&category=women&minPrice=50&maxPrice=149.90&sizes=M&sizes=L&colors=navy&colors=light-blue&sort=price_asc'),
    ).toEqual({
      q: 'linen shirt',
      category: 'women',
      minPrice: '50',
      maxPrice: '149.90',
      sizes: ['M', 'L'],
      colors: ['navy', 'light-blue'],
      sort: 'price_asc',
    })
  })

  it('gives the defaults for an empty URL', () => {
    expect(parse('')).toEqual(EMPTY_DISCOVERY_SEARCH)
  })

  it.each([
    ['a search longer than 100 characters', `q=${'a'.repeat(101)}`],
    ['a blank search', 'q=%20%20'],
    ['a malformed category slug', 'category=Bad_Slug'],
    ['a negative price', 'minPrice=-5&maxPrice=-1'],
    ['a non-numeric price', 'minPrice=abc&maxPrice=1e3'],
    ['a price with three decimals', 'minPrice=1.999'],
    ['a price above the API maximum', 'maxPrice=100000000'],
    ['an unknown sort', 'sort=cheapest'],
    ['the name sort, not offered here', 'sort=name'],
    ['a blank or too long size', `sizes=%20&sizes=${'X'.repeat(21)}`],
    ['a malformed color code', 'colors=Navy&colors=light_blue&colors=%23fff'],
  ])('drops %s instead of failing', (_, query) => {
    expect(parse(query)).toEqual(EMPTY_DISCOVERY_SEARCH)
  })

  it('keeps the valid values next to dropped ones', () => {
    expect(parse('sizes=M&sizes=%20&colors=navy&colors=NAVY&minPrice=x&maxPrice=80&sort=bogus')).toEqual({
      ...EMPTY_DISCOVERY_SEARCH,
      sizes: ['M'],
      colors: ['navy'],
      maxPrice: '80',
    })
  })

  it('drops the maximum price when it is below the minimum price', () => {
    expect(parse('minPrice=100&maxPrice=99.99')).toMatchObject({ minPrice: '100', maxPrice: '' })
    expect(parse('minPrice=100&maxPrice=100.00')).toMatchObject({ minPrice: '100', maxPrice: '100.00' })
  })

  it('removes duplicates and keeps at most 20 values per list', () => {
    const many = Array.from({ length: 25 }, (_, index) => `sizes=${index}`).join('&')
    expect(parse(`sizes=M&sizes=M&${many}`).sizes).toHaveLength(20)
    expect(parse('sizes=M&sizes=M').sizes).toEqual(['M'])
  })

  it('ignores the search and the category filter on a category page (the category is fixed by the path)', () => {
    expect(parse('q=shirt&category=men&sizes=M', 'category')).toEqual({ ...EMPTY_DISCOVERY_SEARCH, sizes: ['M'] })
  })
})

describe('toDiscoverySearchParams', () => {
  it('writes repeated sizes and colors and leaves out unset values and the default sort', () => {
    const search = { ...EMPTY_DISCOVERY_SEARCH, q: 'shirt', sizes: ['M', 'L'], colors: ['navy'], minPrice: '10' }
    expect(toDiscoverySearchParams(search).toString()).toBe('q=shirt&minPrice=10&sizes=M&sizes=L&colors=navy')
    expect(toDiscoverySearchParams(EMPTY_DISCOVERY_SEARCH).toString()).toBe('')
  })

  it('round-trips through the parser', () => {
    const search = parse('q=%D7%97%D7%95%D7%9C%D7%A6%D7%94&category=women&maxPrice=90&colors=navy&sort=price_desc')
    expect(parse(toDiscoverySearchParams(search).toString())).toEqual(search)
  })
})

describe('productSearchPath', () => {
  it('opens /products with the trimmed search, or every product for a blank one', () => {
    expect(productSearchPath('  linen shirt ')).toBe('/products?q=linen+shirt')
    expect(productSearchPath('   ')).toBe('/products')
    expect(productSearchPath('.*(')).toBe('/products?q=.*%28')
  })
})

describe('request parameters', () => {
  const search = { ...EMPTY_DISCOVERY_SEARCH, q: 'shirt', category: 'men', minPrice: '10', sizes: ['M'], sort: 'price_asc' as const }

  it('sends only the criteria that are set', () => {
    expect(toListingCriteria(search)).toEqual({ category: 'men', q: 'shirt', minPrice: '10', sizes: ['M'], sort: 'price_asc' })
    expect(toListingCriteria(EMPTY_DISCOVERY_SEARCH)).toEqual({ sort: 'newest' })
  })

  it('uses the category fixed by the page', () => {
    expect(toListingCriteria({ ...EMPTY_DISCOVERY_SEARCH }, 'women')).toEqual({ category: 'women', sort: 'newest' })
  })

  it('asks for filter options by category and search only', () => {
    expect(toFilterOptionsParams(search)).toEqual({ category: 'men', q: 'shirt' })
    expect(toFilterOptionsParams(EMPTY_DISCOVERY_SEARCH, 'women')).toEqual({ category: 'women' })
  })
})

describe('filter helpers', () => {
  const search = {
    ...EMPTY_DISCOVERY_SEARCH,
    q: 'shirt',
    category: 'men',
    maxPrice: '90',
    sizes: ['M', 'L'],
    colors: ['navy'],
    sort: 'price_desc' as const,
  }

  it('counts the category, the price range and each size and color', () => {
    expect(activeFilterCount(search)).toBe(5)
    expect(activeFilterCount({ ...EMPTY_DISCOVERY_SEARCH, q: 'shirt', sort: 'price_asc' })).toBe(0)
  })

  it('clears every filter but keeps the search and the sort', () => {
    expect(withoutFilters(search)).toEqual({ ...EMPTY_DISCOVERY_SEARCH, q: 'shirt', sort: 'price_desc' })
  })

  it('toggles a value of a multi-select', () => {
    expect(toggleValue(['M'], 'L')).toEqual(['M', 'L'])
    expect(toggleValue(['M', 'L'], 'M')).toEqual(['L'])
  })
})

describe('priceRangeSchema', () => {
  it('accepts empty bounds and valid prices', () => {
    expect(priceRangeSchema.safeParse({ minPrice: '', maxPrice: '' }).success).toBe(true)
    expect(priceRangeSchema.safeParse({ minPrice: ' 10.5 ', maxPrice: '10.50' }).data).toEqual({ minPrice: '10.5', maxPrice: '10.50' })
  })

  it('reports a minimum above the maximum on minPrice, comparing exactly', () => {
    const result = priceRangeSchema.safeParse({ minPrice: '100.01', maxPrice: '100' })
    expect(result.error?.issues).toMatchObject([{ path: ['minPrice'], message: 'rangeInvalid' }])
  })

  it('reports a malformed price on its own field', () => {
    const result = priceRangeSchema.safeParse({ minPrice: '10', maxPrice: '-1' })
    expect(result.error?.issues).toMatchObject([{ path: ['maxPrice'], message: 'invalid' }])
  })
})
