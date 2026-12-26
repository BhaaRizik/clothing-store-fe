import type { ZodType } from 'zod'
import type { ProductListingCriteria } from '../hooks/useProductListing'
import {
  categorySlugSchema,
  colorCodeSchema,
  DEFAULT_DISCOVERY_SORT,
  isInvertedRange,
  MAX_SELECTED_VALUES,
  priceSchema,
  searchQuerySchema,
  sizeSchema,
  sortSchema,
  type DiscoverySort,
} from '../schemas/discoverySearchSchema'
import type { ProductFilterOptionsParams } from '../types/product'

/**
 * The product discovery state kept in the URL (`?q&category&minPrice&maxPrice&sizes&colors&sort`, with `sizes` and
 * `colors` repeated). An empty string or list means "not set". The page of "Load more" is not part of it.
 */
export type DiscoverySearch = {
  q: string
  category: string
  minPrice: string
  maxPrice: string
  sizes: string[]
  colors: string[]
  sort: DiscoverySort
}

/**
 * Where the discovery UI is shown: `all` (`/products`: search and a category filter) or `category`
 * (`/categories/:slug`: the category is fixed by the path and there is no search).
 */
export type DiscoveryScope = 'all' | 'category'

export const EMPTY_DISCOVERY_SEARCH: DiscoverySearch = {
  q: '',
  category: '',
  minPrice: '',
  maxPrice: '',
  sizes: [],
  colors: [],
  sort: DEFAULT_DISCOVERY_SORT,
}

const valueOr = <T>(schema: ZodType<T>, value: string | null, fallback: T): T => {
  if (value === null) return fallback
  const result = schema.safeParse(value)
  return result.success ? result.data : fallback
}

/** Valid, distinct values of a repeated parameter, at most as many as the API accepts. */
function listOf(schema: ZodType<string>, values: string[]): string[] {
  const valid = values.flatMap((value) => {
    const result = schema.safeParse(value)
    return result.success ? [result.data] : []
  })
  return [...new Set(valid)].slice(0, MAX_SELECTED_VALUES)
}

/**
 * Reads the discovery state from the URL. Anything invalid (an edited or outdated link) is dropped instead of being
 * sent, so the page never fails because of it; so is a maximum price below the minimum price.
 */
export function parseDiscoverySearch(params: URLSearchParams, scope: DiscoveryScope): DiscoverySearch {
  const minPrice = valueOr(priceSchema, params.get('minPrice'), '')
  const maxPrice = valueOr(priceSchema, params.get('maxPrice'), '')
  return {
    q: scope === 'all' ? valueOr(searchQuerySchema, params.get('q'), '') : '',
    category: scope === 'all' ? valueOr(categorySlugSchema, params.get('category'), '') : '',
    minPrice,
    maxPrice: isInvertedRange(minPrice, maxPrice) ? '' : maxPrice,
    sizes: listOf(sizeSchema, params.getAll('sizes')),
    colors: listOf(colorCodeSchema, params.getAll('colors')),
    sort: valueOr(sortSchema, params.get('sort'), DEFAULT_DISCOVERY_SORT),
  }
}

/** URL search params of a discovery state; unset values and the default sort are left out. */
export function toDiscoverySearchParams(search: DiscoverySearch): URLSearchParams {
  const params = new URLSearchParams()
  if (search.q) params.set('q', search.q)
  if (search.category) params.set('category', search.category)
  if (search.minPrice) params.set('minPrice', search.minPrice)
  if (search.maxPrice) params.set('maxPrice', search.maxPrice)
  for (const size of search.sizes) params.append('sizes', size)
  for (const color of search.colors) params.append('colors', color)
  if (search.sort !== DEFAULT_DISCOVERY_SORT) params.set('sort', search.sort)
  return params
}

/** The category requested: the one fixed by the page, otherwise the category filter. */
const categoryOf = (search: DiscoverySearch, fixedCategory?: string): string => fixedCategory ?? search.category

/** Product list request parameters (without page and page size); unset criteria are left out. */
export function toListingCriteria(search: DiscoverySearch, fixedCategory?: string): ProductListingCriteria {
  const category = categoryOf(search, fixedCategory)
  return {
    ...(category && { category }),
    ...(search.q && { q: search.q }),
    ...(search.minPrice && { minPrice: search.minPrice }),
    ...(search.maxPrice && { maxPrice: search.maxPrice }),
    ...(search.sizes.length > 0 && { sizes: search.sizes }),
    ...(search.colors.length > 0 && { colors: search.colors }),
    sort: search.sort,
  }
}

/** Filter-options request parameters: the options depend on the category and the search only. */
export function toFilterOptionsParams(search: DiscoverySearch, fixedCategory?: string): ProductFilterOptionsParams {
  const category = categoryOf(search, fixedCategory)
  return { ...(category && { category }), ...(search.q && { q: search.q }) }
}

/** Number of applied filters (the category filter, the price range, each size and color); search and sort excluded. */
export const activeFilterCount = (search: DiscoverySearch): number =>
  (search.category ? 1 : 0) + (search.minPrice || search.maxPrice ? 1 : 0) + search.sizes.length + search.colors.length

/** "Clear all filters": keeps the search and the sort order. */
export const withoutFilters = (search: DiscoverySearch): DiscoverySearch => ({
  ...EMPTY_DISCOVERY_SEARCH,
  q: search.q,
  sort: search.sort,
})

/** Adds `value` to a multi-select list, or removes it when already selected. */
export const toggleValue = (values: string[], value: string): string[] =>
  values.includes(value) ? values.filter((current) => current !== value) : [...values, value]
