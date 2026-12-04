import type { QueryClient } from '@tanstack/react-query'
import { redirect, type LoaderFunctionArgs } from 'react-router'
import { isApiError } from '@/shared/api/apiError'
import { adminKeys } from '../hooks/adminKeys'
import { adminMeQuery } from '../hooks/adminQueries'
import { adminSessionStore } from '../hooks/adminSessionStore'
import { adminLoginPath, safeAdminRedirect } from '../utils/safeRedirect'

const requestedPath = (request: Request) => {
  const url = new URL(request.url)
  return `${url.pathname}${url.search}`
}

/**
 * Guard of the signed-in admin area. Without a valid session nothing is requested and the user is sent to the
 * login page. Otherwise the admin is loaded (`GET /admin/me`): a rejected token (401) or a non-admin token (403)
 * ends the session; any other failure is shown by the route error element.
 */
export function createAdminGuardLoader(queryClient: QueryClient) {
  return async function adminGuardLoader({ request }: LoaderFunctionArgs) {
    const session = adminSessionStore.get()
    if (!session) {
      queryClient.removeQueries({ queryKey: adminKeys.all })
      throw redirect(adminLoginPath(requestedPath(request)))
    }
    try {
      await queryClient.ensureQueryData(adminMeQuery(session.accessToken))
      return null
    } catch (error) {
      if (!isApiError(error) || (error.status !== 401 && error.status !== 403)) throw error
      adminSessionStore.clear(session.accessToken)
      queryClient.removeQueries({ queryKey: adminKeys.all })
      throw redirect(error.status === 401 ? adminLoginPath(requestedPath(request)) : adminLoginPath())
    }
  }
}

/** A signed-in admin does not see the login page: they continue to `redirectTo` (when safe) or `/admin`. */
export function adminLoginLoader({ request }: LoaderFunctionArgs) {
  if (!adminSessionStore.get()) return null
  throw redirect(safeAdminRedirect(new URL(request.url).searchParams.get('redirectTo')))
}
