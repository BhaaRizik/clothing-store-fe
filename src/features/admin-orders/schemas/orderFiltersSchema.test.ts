import { describe, expect, it } from 'vitest'
import { EMPTY_ORDER_FILTERS, isCalendarDate, orderFiltersSchema } from './orderFiltersSchema'

const validate = (overrides: Partial<typeof EMPTY_ORDER_FILTERS>) => orderFiltersSchema.safeParse({ ...EMPTY_ORDER_FILTERS, ...overrides })

const messages = (result: ReturnType<typeof validate>) =>
  result.success ? [] : result.error.issues.map((issue) => [issue.path.join('.'), issue.message])

describe('orderFiltersSchema', () => {
  it('accepts empty filters (any order)', () => {
    expect(validate({})).toEqual({ success: true, data: EMPTY_ORDER_FILTERS })
  })

  it('accepts a full order number, trimmed and upper-cased', () => {
    const result = validate({ orderNumber: '  cs-20261208-abc234 ' })
    expect(result.success && result.data.orderNumber).toBe('CS-20261208-ABC234')
  })

  it.each(['CS-2026-000123', 'CS-20261208', 'XX-20261208-ABC234', 'CS-20261208-ABC23!'])('rejects the order number %s', (orderNumber) => {
    expect(messages(validate({ orderNumber }))).toEqual([['orderNumber', 'orderNumberInvalid']])
  })

  it('rejects dates that are not real calendar days', () => {
    expect(messages(validate({ from: '2026-02-30' }))).toEqual([['from', 'dateInvalid']])
    expect(messages(validate({ to: '08/12/2026' }))).toEqual([['to', 'dateInvalid']])
  })

  it('accepts a single day and rejects an end date before the start date', () => {
    expect(validate({ from: '2026-12-08', to: '2026-12-08' }).success).toBe(true)
    expect(messages(validate({ from: '2026-12-08', to: '2026-12-07' }))).toEqual([['to', 'dateRangeInvalid']])
  })

  it('accepts only supported statuses, methods and sorts', () => {
    expect(validate({ status: 'READY_FOR_PICKUP', method: 'PICKUP', sort: 'total_desc' }).success).toBe(true)
    expect(orderFiltersSchema.safeParse({ ...EMPTY_ORDER_FILTERS, status: 'CANCELLED' }).success).toBe(false)
    expect(orderFiltersSchema.safeParse({ ...EMPTY_ORDER_FILTERS, sort: 'name' }).success).toBe(false)
  })
})

describe('isCalendarDate', () => {
  it.each([
    ['2024-02-29', true],
    ['2025-02-29', false],
    ['2026-13-01', false],
    ['2026-1-01', false],
  ])('%s → %s', (value, expected) => {
    expect(isCalendarDate(value)).toBe(expected)
  })
})
