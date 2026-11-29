import { useMutation, useQueryClient, type QueryClient } from '@tanstack/react-query'
import { isApiError } from '@/shared/api/apiError'
import { isOutcomeUnknown } from '@/shared/api/errorCopy'
import type { Language } from '@/shared/i18n/language'
import { addCartItem, createCart } from '../api/cartApi'
import type { AddCartItemRequest } from '../types/cart'
import { applyCartResponse, inOperationLanguage, isCartNotFound } from './cartCache'
import { cartIdStore } from './cartIdStore'
import { cartKeys } from './cartKeys'

async function createStoredCart(queryClient: QueryClient, language: Language): Promise<string> {
  const cart = await createCart(language)
  await applyCartResponse(queryClient, { cart, language })
  return cart.id
}

/**
 * Adds a variant to the cart, creating the cart first when there is none.
 * A stale stored id (CART_NOT_FOUND) is replaced by a new cart and the add is retried once.
 * All requests of one add use the language the add started in.
 * After a conflict, or a network/timeout/server failure (the add may have been applied), the cart is reloaded.
 */
export function useAddToCart() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (item: AddCartItemRequest) =>
      inOperationLanguage(async (language) => {
        const storedId = cartIdStore.get()
        if (storedId) {
          try {
            return await addCartItem(storedId, item, language)
          } catch (error) {
            if (!isCartNotFound(error)) throw error
            cartIdStore.clear(storedId)
          }
        }
        return addCartItem(await createStoredCart(queryClient, language), item, language)
      }),
    onSuccess: (result) => applyCartResponse(queryClient, result),
    onError: (error) => {
      if ((isApiError(error) && error.code === 'CART_CONFLICT') || isOutcomeUnknown(error)) {
        void queryClient.invalidateQueries({ queryKey: cartKeys.all })
      }
    },
  })
}
