import {
  dateFilterSchema,
  EMPTY_ORDER_FILTERS,
  methodFilterSchema,
  orderNumberFilterSchema,
  sortSchema,
  statusFilterSchema,
  type OrderFilters,
} from '../schemas/orderFiltersSchema'
import { DEFAULT_ORDER_SORT, type AdminOrderListParams } from '../types/adminOrder'

export const ADMIN_ORDERS_PAGE_SIZE = 20

/** The list state kept in the URL (`?status&method&orderNumber&from&to&sort&page`); `page` is one-based. */
export type OrderListSearch = {
  filters: OrderFilters
  page: number
}

const valueOr = <T>(result: { success: true; data: T } | { success: false }, fallback: T): T =>
  result.success ? result.data : fallback

/**
 * Reads the list state from the URL. A value that is not valid (an edited or outdated link) is ignored rather than
 * sent, and so is a `to` date before `from`; the form then shows only what is applied.
 */
export function parseOrderListSearch(params: URLSearchParams): OrderListSearch {
  const read = (name: string) => params.get(name) ?? ''
  const from = valueOr(dateFilterSchema.safeParse(read('from')), '')
  const to = valueOr(dateFilterSchema.safeParse(read('to')), '')
  const filters: OrderFilters = {
    status: valueOr(statusFilterSchema.safeParse(read('status')), ''),
    method: valueOr(methodFilterSchema.safeParse(read('method')), ''),
    orderNumber: valueOr(orderNumberFilterSchema.safeParse(read('orderNumber')), ''),
    from,
    to: from !== '' && to !== '' && to < from ? '' : to,
    sort: valueOr(sortSchema.safeParse(read('sort')), DEFAULT_ORDER_SORT),
  }
  const page = Number(read('page'))
  return { filters, page: Number.isSafeInteger(page) && page >= 1 ? page : 1 }
}

/** URL search params for a list state; empty filters, the default sort and the first page are left out. */
export function toOrderListSearchParams({ filters, page }: OrderListSearch): URLSearchParams {
  const params = new URLSearchParams()
  if (filters.status) params.set('status', filters.status)
  if (filters.method) params.set('method', filters.method)
  if (filters.orderNumber) params.set('orderNumber', filters.orderNumber)
  if (filters.from) params.set('from', filters.from)
  if (filters.to) params.set('to', filters.to)
  if (filters.sort !== DEFAULT_ORDER_SORT) params.set('sort', filters.sort)
  if (page > 1) params.set('page', String(page))
  return params
}

/** True when any filter narrows the list (the sort order does not). */
export const hasActiveFilters = (filters: OrderFilters): boolean =>
  filters.status !== '' || filters.method !== '' || filters.orderNumber !== '' || filters.from !== '' || filters.to !== ''

/** Start of a local calendar day (`YYYY-MM-DD`) plus `dayOffset` days, as an ISO-8601 instant. */
export function startOfLocalDay(date: string, dayOffset = 0): string {
  const [year = 0, month = 1, day = 1] = date.split('-').map(Number)
  return new Date(year, month - 1, day + dayOffset).toISOString()
}

/**
 * Request parameters for a list state. The admin's local days become instants: from the start of `from`
 * (inclusive) to the start of the day after `to` (exclusive), so `to` covers its whole day.
 */
export function toListParams({ filters, page }: OrderListSearch): AdminOrderListParams {
  return {
    page: page - 1,
    size: ADMIN_ORDERS_PAGE_SIZE,
    sort: filters.sort,
    ...(filters.status && { fulfillmentStatus: filters.status }),
    ...(filters.method && { fulfillmentMethod: filters.method }),
    ...(filters.orderNumber && { orderNumber: filters.orderNumber }),
    ...(filters.from && { createdFrom: startOfLocalDay(filters.from) }),
    ...(filters.to && { createdTo: startOfLocalDay(filters.to, 1) }),
  }
}

/** Defaults of the filter form; also the state "clear filters" returns to (keeping the sort). */
export const clearedFilters = (filters: OrderFilters): OrderFilters => ({ ...EMPTY_ORDER_FILTERS, sort: filters.sort })

export const ADMIN_ORDERS_PATH = '/admin/orders'

/** `?query` of a list state (empty for the default list). */
export function orderListQueryString(search: OrderListSearch): string {
  const query = toOrderListSearchParams(search).toString()
  return query ? `?${query}` : ''
}

export const adminOrderPath = (orderNumber: string) => `${ADMIN_ORDERS_PATH}/${encodeURIComponent(orderNumber)}`

/** Navigation state a list link passes to the order page, so "back to orders" returns to the same filters and page. */
export type OrderListLinkState = { listSearch: string }

/** The list's `?query` carried in navigation state; anything else (direct visit, foreign state) gives the plain list. */
export function listSearchFromState(state: unknown): string {
  if (typeof state !== 'object' || state === null) return ''
  const { listSearch } = state as Record<string, unknown>
  return typeof listSearch === 'string' && listSearch.startsWith('?') ? listSearch : ''
}
