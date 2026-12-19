import { createProduct, setProductActive, updateProduct } from '../api/adminCatalogApi'
import type { CreateProductRequest, UpdateProductRequest } from '../types/adminCatalog'
import { adminCatalogKeys } from './adminCatalogKeys'
import { useAdminCatalogMutation } from './useAdminCatalogMutation'

// Product writes change the product, the product lists and the categories' product counts.
const affectsProduct = (id: string | null) => [
  ...(id ? [adminCatalogKeys.product(id)] : []),
  adminCatalogKeys.productLists(),
  adminCatalogKeys.categories(),
]

export const useCreateProduct = () =>
  useAdminCatalogMutation({
    call: (body: CreateProductRequest, token) => createProduct(body, token),
    affects: () => affectsProduct(null),
  })

export const useUpdateProduct = (id: string) =>
  useAdminCatalogMutation({
    call: (body: UpdateProductRequest, token) => updateProduct(id, body, token),
    affects: () => affectsProduct(id),
  })

export const useSetProductActive = (id: string) =>
  useAdminCatalogMutation({
    call: (active: boolean, token) => setProductActive(id, active, token),
    affects: () => affectsProduct(id),
  })
