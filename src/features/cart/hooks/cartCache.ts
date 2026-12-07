import type { QueryClient } from '@tanstack/react-query'
import { isApiError } from '@/shared/api/apiError'
import { isOutcomeUnknown } from '@/shared/api/errorCopy'
import { currentLanguage } from '@/shared/i18n/i18n'
import type { Language } from '@/shared/i18n/language'
import type { CartResponse } from '../types/cart'
import { cartIdStore } from './cartIdStore'
import { cartKeys } from './cartKeys'

export const isCartNotFound = (error: unknown): boolean => isApiError(error) && error.code === 'CART_NOT_FOUND'

/** A cart response together with the language every request of its operation was sent in. */
export type LocalizedCart = {
  cart: CartResponse
  language: Language
}

/**
 * Runs one cart operation in a single content language, decided once when it starts: every request of the
 * operation (e.g. `POST /cart` then `POST /cart/items`) is sent in it and the response is cached under it,
 * even if the UI language changes while the requests are in flight.
 */
export async function inOperationLanguage(operation: (language: Language) => Promise<CartResponse>): Promise<LocalizedCart> {
  const language = currentLanguage()
  return { cart: await operation(language), language }
}

/**
 * Stores a server-confirmed cart under the language it was requested in. In-flight refetches of the cart (any
 * language) are cancelled so they cannot overwrite the newer response; the copies cached in other languages are
 * outdated and marked stale (an active one, after a mid-request language switch, refetches right away).
 */
export async function applyCartResponse(queryClient: QueryClient, { cart, language }: LocalizedCart): Promise<void> {
  await queryClient.cancelQueries({ queryKey: cartKeys.byId(cart.id) })
  queryClient.setQueryData(cartKeys.detail(cart.id, language), cart)
  void queryClient.invalidateQueries({
    queryKey: cartKeys.byId(cart.id),
    predicate: (query) => query.queryKey.at(-1) !== language,
  })
  cartIdStore.set(cart.id)
}

/**
 * After a failed cart mutation: an expired cart is dropped (the cart shows as empty);
 * other 404/409 answers mean the cart changed on the server, so it is refetched. After a network, timeout or
 * server failure the server may still have applied the change, so the cart is refetched to show confirmed state.
 * Every language of the cart is affected.
 */
export function syncCartAfterError(queryClient: QueryClient, error: unknown, cartId: string): void {
  if (!isApiError(error)) return
  if (isCartNotFound(error)) {
    cartIdStore.clear(cartId)
    return
  }
  if (error.status === 404 || error.status === 409 || isOutcomeUnknown(error)) {
    void queryClient.invalidateQueries({ queryKey: cartKeys.byId(cartId) })
  }
}

/**
 * Forgets the current cart after it was turned into an order: the stored id is dropped (the header and the cart page
 * show an empty cart) and every cached copy of the cart is removed.
 */
export function clearCompletedCart(queryClient: QueryClient): void {
  cartIdStore.clear()
  queryClient.removeQueries({ queryKey: cartKeys.all })
}
