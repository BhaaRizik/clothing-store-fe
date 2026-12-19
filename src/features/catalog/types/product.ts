import type { ImageRef } from '@/shared/types/image'
import type { Money } from '@/shared/types/money'

/** Item of `GET /api/v1/products` (active products only). */
export type ProductCardResponse = {
  id: string
  slug: string
  name: string
  primaryImage: ImageRef | null
  /** May be null if the backend cannot provide a price; the UI shows "Price unavailable". */
  price: Money | null
  salePrice: Money | null
}

/** `price_asc` / `price_desc` order by the price the customer sees (the sale price when there is one). */
export type ProductSort = 'newest' | 'name' | 'price_asc' | 'price_desc'

/**
 * Query of `GET /api/v1/products`. `size` is the PAGE size, not a clothing size. Optional criteria combine with AND;
 * the values inside `sizes` and inside `colors` combine with OR. Prices are inclusive decimal strings on the displayed price.
 */
export type ProductListParams = {
  category?: string
  featured?: boolean
  q?: string
  minPrice?: string
  maxPrice?: string
  sizes?: string[]
  /** Color codes (stable across languages), e.g. `navy`. */
  colors?: string[]
  page: number
  size: number
  sort: ProductSort
}

/** Query of `GET /api/v1/products/filters`: the options reflect the category and the search only. */
export type ProductFilterOptionsParams = {
  category?: string
  q?: string
}

/** `name` is in the requested language; `hexCode` may be missing. */
export type ColorFilterOption = {
  code: string
  name: string
  hexCode: string | null
}

/** `GET /api/v1/products/filters`. Empty lists mean "hide that filter"; `priceRange` null means nothing matches. */
export type ProductFilterOptions = {
  sizes: string[]
  colors: ColorFilterOption[]
  priceRange: { min: Money; max: Money } | null
}
