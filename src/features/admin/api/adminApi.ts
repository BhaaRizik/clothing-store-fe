import { httpClient } from '@/shared/api/httpClient'
import { adminProfileSchema, adminTokenResponseSchema } from '../schemas/adminSchemas'
import type { AdminLoginRequest, AdminProfile, AdminTokenResponse } from '../types/admin'

/**
 * Admin calls carry the token explicitly. The shared client never adds `Authorization`,
 * so storefront and cart requests are sent without credentials.
 */
export const withBearer = (accessToken: string) => ({ headers: { Authorization: `Bearer ${accessToken}` } })

/** Rejects with ApiError 401 INVALID_CREDENTIALS, 429 TOO_MANY_LOGIN_ATTEMPTS or 400 VALIDATION_ERROR. */
export async function loginAdmin(body: AdminLoginRequest): Promise<AdminTokenResponse> {
  const { data } = await httpClient.post<unknown>('/auth/admin/login', body)
  return adminTokenResponseSchema.parse(data)
}

/** Rejects with ApiError 401 AUTHENTICATION_REQUIRED or 403 ACCESS_DENIED. */
export async function getAdminMe(accessToken: string): Promise<AdminProfile> {
  const { data } = await httpClient.get<unknown>('/admin/me', withBearer(accessToken))
  return adminProfileSchema.parse(data)
}
