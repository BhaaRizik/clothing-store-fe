import type { TFunction } from 'i18next'
import { isApiError } from '@/shared/api/apiError'
import { describeError, errorKind } from '@/shared/api/errorCopy'

type CartErrorKey = 'errors.insufficientStock' | 'errors.variantUnavailable' | 'errors.itemNotFound' | 'errors.conflict'

const MESSAGE_KEYS: Record<string, CartErrorKey> = {
  INSUFFICIENT_STOCK: 'errors.insufficientStock',
  VARIANT_UNAVAILABLE: 'errors.variantUnavailable',
  CART_ITEM_NOT_FOUND: 'errors.itemNotFound',
  CART_CONFLICT: 'errors.conflict',
}

const asLimit = (value: unknown): number | null =>
  typeof value === 'number' && Number.isInteger(value) && value > 0 ? value : null

/** Translators bound to the namespaces the message is built from (the `cart` copy and the shared error copy). */
export type CartErrorTranslators = {
  cart: TFunction<'cart'>
  common: TFunction<'common'>
}

/**
 * User-facing message for a failed cart request, by the backend's stable error code, in the language of `t`.
 * Network, timeout and server failures get the shared copy for their kind of failure.
 * `fallbackMaxQuantity` (the cart's `maxItemQuantity`) is used when the error doesn't carry the limit.
 */
export function cartErrorMessage(error: unknown, t: CartErrorTranslators, fallbackMaxQuantity?: number | null): string {
  if (!isApiError(error)) return t.cart('errors.generic')

  if (error.code === 'CART_ITEM_LIMIT_EXCEEDED') {
    const limit = asLimit(error.extensions.maxItemQuantity) ?? asLimit(fallbackMaxQuantity)
    return limit ? t.cart('errors.limit', { count: limit }) : t.cart('errors.limitUnknown')
  }
  // The backend's quantity message is shown verbatim (backend messages are delivered in English only).
  if (error.code === 'VALIDATION_ERROR') {
    return error.fieldErrors.find((fieldError) => fieldError.field === 'quantity')?.message ?? t.cart('errors.generic')
  }
  const key = MESSAGE_KEYS[error.code]
  if (key) return t.cart(key)
  return errorKind(error) === 'other' ? t.cart('errors.generic') : describeError(error, t.common).description
}
