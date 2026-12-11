import type { QueryClient } from '@tanstack/react-query'
import { redirect, type LoaderFunctionArgs } from 'react-router'
import { customerKeys } from '../hooks/customerKeys'
import { customerSessionStore } from '../hooks/customerSessionStore'
import { REDIRECT_PARAM, safeCustomerRedirect, signInPath } from '../utils/authRedirect'

const requestedPath = (request: Request) => {
  const url = new URL(request.url)
  return `${url.pathname}${url.search}`
}

/** Guard of the account area: without a valid session nothing is requested and the customer is sent to sign in. */
export function createAccountGuardLoader(queryClient: QueryClient) {
  return function accountGuardLoader({ request }: LoaderFunctionArgs) {
    if (customerSessionStore.get()) return null
    queryClient.removeQueries({ queryKey: customerKeys.all })
    throw redirect(signInPath(requestedPath(request)))
  }
}

/**
 * Sign-in and register pages are for signed-out visitors: a signed-in customer continues to `?redirect=` (when safe)
 * or My orders. Without a session, any cached customer data is removed.
 */
export function createGuestOnlyLoader(queryClient: QueryClient) {
  return function guestOnlyLoader({ request }: LoaderFunctionArgs) {
    if (!customerSessionStore.get()) {
      queryClient.removeQueries({ queryKey: customerKeys.all })
      return null
    }
    throw redirect(safeCustomerRedirect(new URL(request.url).searchParams.get(REDIRECT_PARAM)))
  }
}
