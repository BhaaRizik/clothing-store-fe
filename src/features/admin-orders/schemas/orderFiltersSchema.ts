import { z } from 'zod'
import { DEFAULT_ORDER_SORT, FULFILLMENT_METHODS, FULFILLMENT_STATUSES, ORDER_SORTS } from '../types/adminOrder'

/** Order numbers look like `CS-20261208-ABC234` (the backend matches them exactly). */
export const ORDER_NUMBER_PATTERN = /^CS-\d{8}-[A-Z0-9]{6}$/

const DATE_PATTERN = /^(\d{4})-(\d{2})-(\d{2})$/

/** Messages are keys of the adminOrders namespace's `filters.validation` group, translated when shown. */
export const FILTER_VALIDATION_KEYS = ['orderNumberInvalid', 'dateInvalid', 'dateRangeInvalid'] as const

export type FilterValidationKey = (typeof FILTER_VALIDATION_KEYS)[number]

export const isFilterValidationKey = (value: unknown): value is FilterValidationKey =>
  typeof value === 'string' && (FILTER_VALIDATION_KEYS as readonly string[]).includes(value)

const key = (value: FilterValidationKey) => value

/** True for a real calendar date written `YYYY-MM-DD` (what a date input produces). */
export function isCalendarDate(value: string): boolean {
  const match = DATE_PATTERN.exec(value)
  if (!match) return false
  const [year, month, day] = [Number(match[1]), Number(match[2]), Number(match[3])]
  const date = new Date(year, month - 1, day)
  return date.getFullYear() === year && date.getMonth() === month - 1 && date.getDate() === day
}

export const statusFilterSchema = z.union([z.literal(''), z.enum(FULFILLMENT_STATUSES)])
export const methodFilterSchema = z.union([z.literal(''), z.enum(FULFILLMENT_METHODS)])
export const sortSchema = z.enum(ORDER_SORTS)

export const orderNumberFilterSchema = z
  .string()
  .trim()
  .toUpperCase()
  .refine((value) => value === '' || ORDER_NUMBER_PATTERN.test(value), key('orderNumberInvalid'))

export const dateFilterSchema = z.string().refine((value) => value === '' || isCalendarDate(value), key('dateInvalid'))

/**
 * The list filters as the admin enters them. An empty string means "any". Dates are local calendar days;
 * `to` is inclusive for the admin (the request covers the whole day).
 */
export const orderFiltersSchema = z
  .object({
    status: statusFilterSchema,
    method: methodFilterSchema,
    orderNumber: orderNumberFilterSchema,
    from: dateFilterSchema,
    to: dateFilterSchema,
    sort: sortSchema,
  })
  .refine(({ from, to }) => from === '' || to === '' || from <= to, { path: ['to'], message: key('dateRangeInvalid') })

export type OrderFiltersInput = z.input<typeof orderFiltersSchema>
export type OrderFilters = z.output<typeof orderFiltersSchema>

export const EMPTY_ORDER_FILTERS: OrderFilters = {
  status: '',
  method: '',
  orderNumber: '',
  from: '',
  to: '',
  sort: DEFAULT_ORDER_SORT,
}
