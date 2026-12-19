import { createVariant, setVariantActive, updateVariant } from '../api/adminCatalogApi'
import type { CreateVariantRequest, UpdateVariantRequest } from '../types/adminCatalog'
import { adminCatalogKeys } from './adminCatalogKeys'
import { useAdminCatalogMutation } from './useAdminCatalogMutation'

// Variant writes change the product (its variants) and the lists' variant and stock totals.
const affectsProduct = (productId: string) => () => [adminCatalogKeys.product(productId), adminCatalogKeys.productLists()]

export const useCreateVariant = (productId: string) =>
  useAdminCatalogMutation({
    call: (body: CreateVariantRequest, token) => createVariant(productId, body, token),
    affects: affectsProduct(productId),
  })

export const useUpdateVariant = (productId: string) =>
  useAdminCatalogMutation({
    call: ({ variantId, body }: { variantId: string; body: UpdateVariantRequest }, token) =>
      updateVariant(productId, variantId, body, token),
    affects: affectsProduct(productId),
  })

export const useSetVariantActive = (productId: string) =>
  useAdminCatalogMutation({
    call: ({ variantId, active }: { variantId: string; active: boolean }, token) =>
      setVariantActive(productId, variantId, active, token),
    affects: affectsProduct(productId),
  })
