import { queryOptions, skipToken } from '@tanstack/react-query'
import { getAccountMe } from '../api/authApi'
import { isUnauthorized } from '../utils/authFailure'
import { customerKeys } from './customerKeys'
import { customerSessionStore } from './customerSessionStore'

/**
 * Runs a customer call; a 401 means the token is no longer accepted, so the session holding that token is dropped
 * (account pages then send the customer to the sign-in page).
 */
export async function withCustomerSession<T>(accessToken: string, call: (accessToken: string) => Promise<T>): Promise<T> {
  try {
    return await call(accessToken)
  } catch (error) {
    if (isUnauthorized(error)) customerSessionStore.reject(accessToken)
    throw error
  }
}

/** The signed-in customer's contact details. Without a token nothing is requested. */
export const customerProfileQuery = (accessToken: string | null) =>
  queryOptions({
    queryKey: customerKeys.me(accessToken),
    queryFn: accessToken ? () => withCustomerSession(accessToken, getAccountMe) : skipToken,
  })
