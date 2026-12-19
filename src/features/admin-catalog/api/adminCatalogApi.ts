import { withBearer } from '@/features/admin'
import { httpClient } from '@/shared/api/httpClient'
import { adminCategoryListSchema } from '../schemas/adminCatalogSchemas'
import type { AdminCategory, CreateCategoryRequest, UpdateCategoryRequest } from '../types/adminCatalog'

// Every call answers 401 AUTHENTICATION_REQUIRED / 403 ACCESS_DENIED without a valid admin token, and
// 400 VALIDATION_ERROR (with field errors) for an invalid body. Write responses are not relied on: the hooks
// reload what changed, so the screens always show the server's state.

const categoryPath = (id: string) => `/admin/categories/${encodeURIComponent(id)}`

export async function getAdminCategories(accessToken: string): Promise<AdminCategory[]> {
  const { data } = await httpClient.get<unknown>('/admin/categories', withBearer(accessToken))
  return adminCategoryListSchema.parse(data)
}

/** Rejects with 409 CATEGORY_SLUG_EXISTS. */
export async function createCategory(body: CreateCategoryRequest, accessToken: string): Promise<void> {
  await httpClient.post('/admin/categories', body, withBearer(accessToken))
}

/** Rejects with 404 CATEGORY_NOT_FOUND. */
export async function updateCategory(id: string, body: UpdateCategoryRequest, accessToken: string): Promise<void> {
  await httpClient.put(categoryPath(id), body, withBearer(accessToken))
}

/** Rejects with 409 CATEGORY_HAS_ACTIVE_PRODUCTS when deactivating a category that still has active products. */
export async function setCategoryActive(id: string, active: boolean, accessToken: string): Promise<void> {
  await httpClient.patch(`${categoryPath(id)}/status`, { active }, withBearer(accessToken))
}
