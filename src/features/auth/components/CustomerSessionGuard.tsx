import { useEffect } from 'react'
import { Outlet, useLocation, useNavigate, useNavigation } from 'react-router'
import { customerSessionStore, useCustomerSession } from '../hooks/customerSessionStore'
import { signInPath } from '../utils/authRedirect'

/**
 * Element of the guarded account routes. When the session ends while a page is open (expiry, a 401, another tab
 * signing out), the customer is sent to sign in and returns here afterwards. Signing out navigates by itself.
 */
export function CustomerSessionGuard() {
  const session = useCustomerSession()
  const { state } = useNavigation()
  const { pathname, search } = useLocation()
  const navigate = useNavigate()

  useEffect(() => {
    if (session || state !== 'idle' || customerSessionStore.wasSignedOut()) return
    void navigate(signInPath(`${pathname}${search}`), { replace: true })
  }, [session, state, pathname, search, navigate])

  return session ? <Outlet /> : null
}
