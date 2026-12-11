export const ACCOUNT_ORDERS_PATH = '/account/orders'
export const ACCOUNT_ORDERS_PAGE_SIZE = 20
/** The backend accepts page indexes 0..10000 (`app.account.orders.pagination.max-page`), i.e. one-based pages up to 10001. */
export const ACCOUNT_ORDERS_MAX_PAGE_INDEX = 10_000

export const accountOrderPath = (orderNumber: string) => `${ACCOUNT_ORDERS_PATH}/${encodeURIComponent(orderNumber)}`

/** `/account/orders` for page 1, `?page=n` (one-based) otherwise. */
export const accountOrdersPagePath = (page: number) => (page > 1 ? `${ACCOUNT_ORDERS_PATH}?page=${page}` : ACCOUNT_ORDERS_PATH)

/**
 * The one-based page from `?page=`: anything that is not a positive integer reads as the first page, and pages past
 * the backend's maximum are clamped to it (so an out-of-range index is never sent).
 */
export function parsePage(value: string | null): number {
  if (value === null || !/^\d+$/.test(value)) return 1
  const page = Number(value)
  return page < 1 ? 1 : Math.min(page, ACCOUNT_ORDERS_MAX_PAGE_INDEX + 1)
}
