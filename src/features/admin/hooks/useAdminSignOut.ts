import { useQueryClient } from '@tanstack/react-query'
import { useNavigate } from 'react-router'
import { ADMIN_LOGIN_PATH } from '../utils/safeRedirect'
import { adminKeys } from './adminKeys'
import { adminSessionStore } from './adminSessionStore'

/** Ends the admin session in this tab: drops the token and every cached admin query, then shows the login page. */
export function useAdminSignOut() {
  const queryClient = useQueryClient()
  const navigate = useNavigate()
  return () => {
    adminSessionStore.signOut()
    queryClient.removeQueries({ queryKey: adminKeys.all })
    void navigate(ADMIN_LOGIN_PATH, { replace: true })
  }
}
