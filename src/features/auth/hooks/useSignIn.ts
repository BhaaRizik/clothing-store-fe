import { useMutation, useQueryClient } from '@tanstack/react-query'
import { loginCustomer, registerCustomer } from '../api/authApi'
import type { CustomerLoginRequest, CustomerRegisterRequest, CustomerTokenResponse } from '../types/auth'
import { customerKeys } from './customerKeys'
import { customerSessionStore } from './customerSessionStore'

function useStartSession() {
  const queryClient = useQueryClient()
  return ({ accessToken, expiresAt }: CustomerTokenResponse) => {
    queryClient.removeQueries({ queryKey: customerKeys.all })
    customerSessionStore.set({ accessToken, expiresAt })
  }
}

/** Signs in and stores the session; data cached for a previous customer is dropped. */
export function useSignIn() {
  const startSession = useStartSession()
  return useMutation({
    mutationFn: (body: CustomerLoginRequest) => loginCustomer(body),
    onSuccess: startSession,
  })
}

/** Creates the account and signs the customer in with the token the backend returns. */
export function useRegister() {
  const startSession = useStartSession()
  return useMutation({
    mutationFn: (body: CustomerRegisterRequest) => registerCustomer(body),
    onSuccess: startSession,
  })
}
