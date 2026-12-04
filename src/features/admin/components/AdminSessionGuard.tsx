import { useEffect } from 'react'
import { Outlet, useLocation, useNavigate, useNavigation } from 'react-router'
import { adminSessionStore, useAdminSession } from '../hooks/adminSessionStore'
import { adminLoginPath } from '../utils/safeRedirect'

/**
 * Element of the guarded admin route. When the session ends while a page is open (an admin call answered 401),
 * the user is sent to the login page and returns here afterwards. Signing out navigates by itself, and other
 * navigations already under way are left to finish.
 */
export function AdminSessionGuard() {
  const session = useAdminSession()
  const { state } = useNavigation()
  const { pathname, search } = useLocation()
  const navigate = useNavigate()

  useEffect(() => {
    if (session || state !== 'idle' || adminSessionStore.wasSignedOut()) return
    void navigate(adminLoginPath(`${pathname}${search}`), { replace: true })
  }, [session, state, pathname, search, navigate])

  return session ? <Outlet /> : null
}
