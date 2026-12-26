import type { AdminProductListParams } from '../types/adminCatalog'

export const ADMIN_PRODUCTS_PATH = '/admin/products'
export const ADMIN_PRODUCTS_PAGE_SIZE = 20
export const SEARCH_MAX_LENGTH = 100

export type ActiveFilter = '' | 'true' | 'false'

/** The list filters as the admin enters them; an empty string means "any". */
export type ProductFilters = {
  q: string
  categoryId: string
  active: ActiveFilter
}

/** The list state kept in the URL (`?q&categoryId&active&page`); `page` is one-based. */
export type ProductListSearch = {
  filters: ProductFilters
  page: number
}

export const EMPTY_PRODUCT_FILTERS: ProductFilters = { q: '', categoryId: '', active: '' }

const CATEGORY_ID = /^[\w-]{1,100}$/

const isActiveFilter = (value: string): value is ActiveFilter => value === '' || value === 'true' || value === 'false'

/** Reads the list state from the URL; a value that is not valid (an edited or outdated link) is ignored. */
export function parseProductListSearch(params: URLSearchParams): ProductListSearch {
  const read = (name: string) => params.get(name) ?? ''
  const q = read('q').trim().slice(0, SEARCH_MAX_LENGTH)
  const categoryId = CATEGORY_ID.test(read('categoryId')) ? read('categoryId') : ''
  const active = read('active')
  const page = Number(read('page'))
  return {
    filters: { q, categoryId, active: isActiveFilter(active) ? active : '' },
    page: Number.isSafeInteger(page) && page >= 1 ? page : 1,
  }
}

/** URL search params for a list state; empty filters and the first page are left out. */
export function toProductListSearchParams({ filters, page }: ProductListSearch): URLSearchParams {
  const params = new URLSearchParams()
  if (filters.q) params.set('q', filters.q)
  if (filters.categoryId) params.set('categoryId', filters.categoryId)
  if (filters.active) params.set('active', filters.active)
  if (page > 1) params.set('page', String(page))
  return params
}

/** `?query` of a list state (empty for the default list). */
export function productListQueryString(search: ProductListSearch): string {
  const query = toProductListSearchParams(search).toString()
  return query ? `?${query}` : ''
}

export const hasActiveFilters = (filters: ProductFilters): boolean =>
  filters.q !== '' || filters.categoryId !== '' || filters.active !== ''

export function toProductListParams({ filters, page }: ProductListSearch): AdminProductListParams {
  return {
    page: page - 1,
    size: ADMIN_PRODUCTS_PAGE_SIZE,
    ...(filters.q && { q: filters.q }),
    ...(filters.categoryId && { categoryId: filters.categoryId }),
    ...(filters.active && { active: filters.active === 'true' }),
  }
}

export const adminProductPath = (id: string) => `${ADMIN_PRODUCTS_PATH}/${encodeURIComponent(id)}`

export const NEW_PRODUCT_PATH = `${ADMIN_PRODUCTS_PATH}/new`

/** Navigation state of links to a product page: the list view to return to, and whether it was just created. */
export type ProductLinkState = { listSearch?: string; created?: boolean }

/** The list's `?query` carried in navigation state; anything else (direct visit, foreign state) gives the plain list. */
export function listSearchFromState(state: unknown): string {
  if (typeof state !== 'object' || state === null) return ''
  const { listSearch } = state as Record<string, unknown>
  return typeof listSearch === 'string' && listSearch.startsWith('?') ? listSearch : ''
}

export function createdFromState(state: unknown): boolean {
  return typeof state === 'object' && state !== null && (state as Record<string, unknown>).created === true
}
