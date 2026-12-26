import { z } from 'zod'
import { SEARCH_MAX_LENGTH } from '../utils/productSearchPath'

/** Limits of the product list API (`GET /api/v1/products`). */
export const MAX_SELECTED_VALUES = 20
const MAX_SIZE_LENGTH = 20
const MAX_COLOR_LENGTH = 50
const MAX_SLUG_LENGTH = 200

/** Lowercase kebab-case, the format of category slugs and color codes. */
const KEBAB_CASE = /^[a-z0-9]+(?:-[a-z0-9]+)*$/
/** A price of 0 or more with at most two decimals, up to 99999999.99 (the API maximum). */
const PRICE = /^\d{1,8}(?:\.\d{1,2})?$/

export const DISCOVERY_SORTS = ['newest', 'price_asc', 'price_desc'] as const
export type DiscoverySort = (typeof DISCOVERY_SORTS)[number]
export const DEFAULT_DISCOVERY_SORT: DiscoverySort = 'newest'

export const searchQuerySchema = z.string().trim().max(SEARCH_MAX_LENGTH)
export const categorySlugSchema = z.string().max(MAX_SLUG_LENGTH).regex(KEBAB_CASE)
export const priceSchema = z.string().regex(PRICE)
export const sizeSchema = z.string().trim().min(1).max(MAX_SIZE_LENGTH)
export const colorCodeSchema = z.string().max(MAX_COLOR_LENGTH).regex(KEBAB_CASE)
export const sortSchema = z.enum(DISCOVERY_SORTS)

/** Message keys of the catalog namespace's `discovery.price` group, translated when shown. */
export type PriceValidationKey = 'invalid' | 'rangeInvalid'

export const isPriceValidationKey = (value: unknown): value is PriceValidationKey =>
  value === 'invalid' || value === 'rangeInvalid'

/** Converts a valid price string to cents, so comparisons are exact (no floating-point rounding). */
export function toCents(price: string): number {
  const [whole = '0', fraction = ''] = price.split('.')
  return Number(whole) * 100 + Number(fraction.padEnd(2, '0'))
}

/** True when both bounds are set and the lower one is above the upper one (the API rejects that range). */
export const isInvertedRange = (minPrice: string, maxPrice: string): boolean =>
  minPrice !== '' && maxPrice !== '' && toCents(minPrice) > toCents(maxPrice)

/**
 * The price inputs as typed: empty means "no bound". A malformed value is reported on its field; a lower bound
 * above the upper bound is reported on `minPrice` (as the API does).
 */
export const priceRangeSchema = z
  .object({ minPrice: z.string().trim(), maxPrice: z.string().trim() })
  .superRefine((range, ctx) => {
    const invalid = (['minPrice', 'maxPrice'] as const).filter((field) => range[field] !== '' && !PRICE.test(range[field]))
    for (const field of invalid) ctx.addIssue({ code: 'custom', path: [field], message: 'invalid' satisfies PriceValidationKey })
    if (invalid.length === 0 && isInvertedRange(range.minPrice, range.maxPrice)) {
      ctx.addIssue({ code: 'custom', path: ['minPrice'], message: 'rangeInvalid' satisfies PriceValidationKey })
    }
  })

export type PriceRange = z.output<typeof priceRangeSchema>
