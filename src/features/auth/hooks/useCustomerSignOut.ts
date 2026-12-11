import { useQueryClient } from '@tanstack/react-query'
import { useNavigate } from 'react-router'
import { customerKeys } from './customerKeys'
import { customerSessionStore } from './customerSessionStore'

/** Ends the customer session in this browser: drops the token and every cached customer query, then shows the home page. */
export function useCustomerSignOut() {
  const queryClient = useQueryClient()
  const navigate = useNavigate()
  return () => {
    customerSessionStore.signOut()
    queryClient.removeQueries({ queryKey: customerKeys.all })
    void navigate('/', { replace: true })
  }
}
