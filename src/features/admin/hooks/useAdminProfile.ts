import { useQuery } from '@tanstack/react-query'
import type { AdminProfile } from '../types/admin'
import { adminMeQuery } from './adminQueries'
import { useAdminSession } from './adminSessionStore'

/** The signed-in admin's profile (already loaded by the admin route guard); null without a session. */
export function useAdminProfile(): AdminProfile | null {
  const session = useAdminSession()
  const { data } = useQuery(adminMeQuery(session?.accessToken ?? null))
  return session ? (data ?? null) : null
}
