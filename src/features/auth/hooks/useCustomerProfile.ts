import { useQuery } from '@tanstack/react-query'
import { customerProfileQuery } from './customerQueries'
import { useCustomerSession } from './customerSessionStore'

/** `GET /account/me` for the signed-in customer; idle (nothing requested) without a session. */
export function useCustomerProfile() {
  const session = useCustomerSession()
  return useQuery(customerProfileQuery(session?.accessToken ?? null))
}
