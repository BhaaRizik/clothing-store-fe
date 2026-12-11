import { useQueryClient } from '@tanstack/react-query'
import { useEffect, useRef } from 'react'
import { customerKeys } from './customerKeys'
import { useCustomerSession } from './customerSessionStore'

/**
 * Drops cached customer data when the session that loaded it ends or is replaced (expiry, a rejected token, or
 * another tab signing out or in as someone else), so one customer's orders are never shown under another session.
 * Signing in from no session needs nothing here: the sign-in itself clears the cache.
 */
export function useCustomerDataReset() {
  const queryClient = useQueryClient()
  const token = useCustomerSession()?.accessToken ?? null
  const previous = useRef(token)
  useEffect(() => {
    if (previous.current !== null && previous.current !== token) queryClient.removeQueries({ queryKey: customerKeys.all })
    previous.current = token
  }, [token, queryClient])
}
