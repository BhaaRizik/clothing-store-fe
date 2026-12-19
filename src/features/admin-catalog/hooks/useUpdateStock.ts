import { useQueryClient } from '@tanstack/react-query'
import { isApiError } from '@/shared/api/apiError'
import { updateStock } from '../api/adminCatalogApi'
import type { UpdateStockRequest } from '../types/adminCatalog'
import { adminCatalogKeys } from './adminCatalogKeys'
import { useAdminCatalogMutation } from './useAdminCatalogMutation'

/** The stock changed since the admin loaded it (another admin, or an order): it was not overwritten. */
export const isStockConflict = (error: unknown): boolean =>
  isApiError(error) && error.status === 409 && error.code === 'STOCK_CONFLICT'

/** The stock the backend has now, sent with 409 STOCK_CONFLICT as `currentStockQuantity` (null when missing). */
export function currentStockOf(error: unknown): number | null {
  if (!isApiError(error)) return null
  const value = error.extensions.currentStockQuantity
  return typeof value === 'number' && Number.isSafeInteger(value) && value >= 0 ? value : null
}

/**
 * Sets a variant's stock, sent with the stock the admin saw. On a conflict the product is reloaded before the
 * failure is reported, so the message can show the current stock and the next try is sent against it.
 */
export function useUpdateStock(productId: string) {
  const queryClient = useQueryClient()
  return useAdminCatalogMutation({
    call: async ({ variantId, body }: { variantId: string; body: UpdateStockRequest }, token) => {
      try {
        await updateStock(productId, variantId, body, token)
      } catch (error) {
        if (isStockConflict(error)) await queryClient.refetchQueries({ queryKey: adminCatalogKeys.product(productId) })
        throw error
      }
    },
    affects: () => [adminCatalogKeys.product(productId), adminCatalogKeys.productLists()],
  })
}
