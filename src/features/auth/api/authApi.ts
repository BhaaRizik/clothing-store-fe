import { httpClient } from '@/shared/api/httpClient'
import { customerProfileSchema, customerTokenResponseSchema } from '../schemas/authSchemas'
import type { CustomerLoginRequest, CustomerProfile, CustomerRegisterRequest, CustomerTokenResponse } from '../types/auth'

/**
 * Customer calls carry the customer token explicitly, per request. The shared client never adds `Authorization`,
 * so storefront and admin requests never receive the customer token (and customer requests never the admin one).
 */
export const customerBearer = (accessToken: string) => ({ Authorization: `Bearer ${accessToken}` })

/** Rejects with 400 VALIDATION_ERROR (field errors) or 409 EMAIL_ALREADY_REGISTERED. */
export async function registerCustomer(body: CustomerRegisterRequest): Promise<CustomerTokenResponse> {
  const { data } = await httpClient.post<unknown>('/auth/customer/register', body)
  return customerTokenResponseSchema.parse(data)
}

/** Rejects with 401 INVALID_CREDENTIALS, 429 TOO_MANY_LOGIN_ATTEMPTS or 400 VALIDATION_ERROR. */
export async function loginCustomer(body: CustomerLoginRequest): Promise<CustomerTokenResponse> {
  const { data } = await httpClient.post<unknown>('/auth/customer/login', body)
  return customerTokenResponseSchema.parse(data)
}

/** Rejects with 401 when the token is no longer accepted. */
export async function getAccountMe(accessToken: string): Promise<CustomerProfile> {
  const { data } = await httpClient.get<unknown>('/account/me', { headers: customerBearer(accessToken) })
  return customerProfileSchema.parse(data)
}
