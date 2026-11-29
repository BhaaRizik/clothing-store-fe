import { useMutation, useQueryClient } from '@tanstack/react-query'
import { removeCartItem } from '../api/cartApi'
import { applyCartResponse, inOperationLanguage, syncCartAfterError } from './cartCache'

export function useRemoveCartItem(cartId: string) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (variantId: string) => inOperationLanguage((language) => removeCartItem(cartId, variantId, language)),
    onSuccess: (result) => applyCartResponse(queryClient, result),
    onError: (error) => syncCartAfterError(queryClient, error, cartId),
  })
}
