import { describe, expect, it } from 'vitest'
import { EMPTY_ORDER_FILTERS } from '../schemas/orderFiltersSchema'
import {
  hasActiveFilters,
  listSearchFromState,
  parseOrderListSearch,
  startOfLocalDay,
  toListParams,
  toOrderListSearchParams,
} from './orderListSearch'

const parse = (query: string) => parseOrderListSearch(new URLSearchParams(query))

describe('order list URL state', () => {
  it('reads the defaults from an empty query', () => {
    expect(parse('')).toEqual({ filters: EMPTY_ORDER_FILTERS, page: 1 })
  })

  it('round-trips every filter, the sort and the page', () => {
    const query = 'status=SHIPPED&method=DELIVERY&orderNumber=CS-20261208-ABC234&from=2026-12-01&to=2026-12-08&sort=oldest&page=3'
    const search = parse(query)
    expect(search).toEqual({
      filters: { status: 'SHIPPED', method: 'DELIVERY', orderNumber: 'CS-20261208-ABC234', from: '2026-12-01', to: '2026-12-08', sort: 'oldest' },
      page: 3,
    })
    expect(toOrderListSearchParams(search).toString()).toBe(query)
  })

  it('ignores invalid values from an edited link instead of sending them', () => {
    expect(parse('status=CANCELLED&method=x&orderNumber=123&from=2026-02-30&sort=name&page=-2')).toEqual({ filters: EMPTY_ORDER_FILTERS, page: 1 })
    expect(parse('from=2026-12-08&to=2026-12-01').filters).toMatchObject({ from: '2026-12-08', to: '' })
  })

  it('leaves the default sort and the first page out of the URL', () => {
    expect(toOrderListSearchParams({ filters: EMPTY_ORDER_FILTERS, page: 1 }).toString()).toBe('')
  })

  it('counts filters but not the sort as active', () => {
    expect(hasActiveFilters({ ...EMPTY_ORDER_FILTERS, sort: 'oldest' })).toBe(false)
    expect(hasActiveFilters({ ...EMPTY_ORDER_FILTERS, method: 'PICKUP' })).toBe(true)
  })
})

describe('toListParams', () => {
  it('sends a zero-based page, the page size and the sort, without empty filters', () => {
    expect(toListParams(parse('page=2'))).toEqual({ page: 1, size: 20, sort: 'newest' })
  })

  it('turns local days into instants: from the start of `from` to the start of the day after `to`', () => {
    const params = toListParams(parse('status=NEW&method=PICKUP&orderNumber=CS-20261208-ABC234&from=2026-12-01&to=2026-12-31'))
    expect(params).toEqual({
      page: 0,
      size: 20,
      sort: 'newest',
      fulfillmentStatus: 'NEW',
      fulfillmentMethod: 'PICKUP',
      orderNumber: 'CS-20261208-ABC234',
      createdFrom: new Date(2026, 11, 1).toISOString(),
      createdTo: new Date(2027, 0, 1).toISOString(),
    })
  })

  it('computes the start of a local day', () => {
    expect(startOfLocalDay('2026-02-28', 1)).toBe(new Date(2026, 2, 1).toISOString())
  })
})

describe('listSearchFromState', () => {
  it('keeps only a query string handed over by the list', () => {
    expect(listSearchFromState({ listSearch: '?status=NEW' })).toBe('?status=NEW')
    expect(listSearchFromState({ listSearch: 'https://evil.example' })).toBe('')
    expect(listSearchFromState(null)).toBe('')
  })
})
