import { isApiError, type ApiFieldError } from '@/shared/api/apiError'
import { isServerField, type ServerField } from '../schemas/checkoutSchema'

/** What a failed `POST /checkout/payments` means for the checkout page. */
export type PaymentFailure =
  | { kind: 'totalChanged' }
  | { kind: 'itemsUnavailable' }
  | { kind: 'cartGone' }
  | { kind: 'signInRequired' }
  | { kind: 'fields'; fields: ServerField[] }
  | { kind: 'other'; error: unknown }

const knownFields = (fieldErrors: readonly ApiFieldError[]): ServerField[] => [
  ...new Set(fieldErrors.map(({ field }) => field).filter(isServerField)),
]

export function toPaymentFailure(error: unknown): PaymentFailure {
  if (!isApiError(error)) return { kind: 'other', error }
  // Only a request sent with a customer token can be rejected as unauthenticated.
  if (error.status === 401) return { kind: 'signInRequired' }
  switch (error.code) {
    case 'CHECKOUT_TOTAL_CHANGED':
      return { kind: 'totalChanged' }
    case 'CHECKOUT_ITEMS_UNAVAILABLE':
      return { kind: 'itemsUnavailable' }
    case 'CART_EMPTY':
    case 'CART_NOT_FOUND':
      return { kind: 'cartGone' }
    case 'VALIDATION_ERROR': {
      const fields = knownFields(error.fieldErrors)
      return fields.length > 0 ? { kind: 'fields', fields } : { kind: 'other', error }
    }
    default:
      return { kind: 'other', error }
  }
}

/** The quote cannot be made because there is nothing to check out. */
export const isCartGone = (error: unknown): boolean =>
  isApiError(error) && (error.code === 'CART_EMPTY' || error.code === 'CART_NOT_FOUND')
