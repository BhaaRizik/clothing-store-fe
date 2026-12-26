// Used by the always-loaded header, so it stays free of the validation library and of the discovery code.

export const PRODUCTS_PATH = '/products'

/** Longest search the product list API accepts (after trimming). */
export const SEARCH_MAX_LENGTH = 100

/** `/products` URL of a search: a new search, without filters; a blank search lists every product. */
export function productSearchPath(q: string): string {
  const term = q.trim()
  return term ? `${PRODUCTS_PATH}?${new URLSearchParams({ q: term }).toString()}` : PRODUCTS_PATH
}
