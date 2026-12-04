import { queryOptions, skipToken } from '@tanstack/react-query'
import { isApiError } from '@/shared/api/apiError'
import { getAdminMe } from '../api/adminApi'
import { adminKeys } from './adminKeys'
import { adminSessionStore } from './adminSessionStore'

/**
 * Runs an admin call; a 401 means the token is no longer accepted, so the session is dropped
 * (the admin area then sends the user to the login page).
 */
export async function withAdminSession<T>(accessToken: string, call: (accessToken: string) => Promise<T>): Promise<T> {
  try {
    return await call(accessToken)
  } catch (error) {
    if (isApiError(error) && error.status === 401) adminSessionStore.clear(accessToken)
    throw error
  }
}

/** The signed-in admin. Without a token nothing is requested. */
export const adminMeQuery = (accessToken: string | null) =>
  queryOptions({
    queryKey: adminKeys.me(),
    queryFn: accessToken ? () => withAdminSession(accessToken, getAdminMe) : skipToken,
  })
