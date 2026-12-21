import { createCategory, setCategoryActive, updateCategory } from '../api/adminCatalogApi'
import type { CreateCategoryRequest, UpdateCategoryRequest } from '../types/adminCatalog'
import { adminCatalogKeys } from './adminCatalogKeys'
import { useAdminCatalogMutation } from './useAdminCatalogMutation'

// A category change is visible in product lists and forms too (category names, counts), so all catalog data is reloaded.
const affectsCatalog = () => [adminCatalogKeys.all]

export const useCreateCategory = () =>
  useAdminCatalogMutation({
    call: (body: CreateCategoryRequest, token) => createCategory(body, token),
    affects: affectsCatalog,
  })

export const useUpdateCategory = () =>
  useAdminCatalogMutation({
    call: ({ id, body }: { id: string; body: UpdateCategoryRequest }, token) => updateCategory(id, body, token),
    affects: affectsCatalog,
  })

export const useSetCategoryActive = () =>
  useAdminCatalogMutation({
    call: ({ id, active }: { id: string; active: boolean }, token) => setCategoryActive(id, active, token),
    affects: affectsCatalog,
  })
