import { useMutation, useQueryClient } from '@tanstack/react-query'
import { loginAdmin } from '../api/adminApi'
import type { AdminLoginRequest } from '../types/admin'
import { adminKeys } from './adminKeys'
import { adminSessionStore } from './adminSessionStore'

/** Signs in and stores the session; data cached for a previous admin is dropped. */
export function useAdminLogin() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (body: AdminLoginRequest) => loginAdmin(body),
    onSuccess: ({ accessToken, expiresAt }) => {
      queryClient.removeQueries({ queryKey: adminKeys.all })
      adminSessionStore.set({ accessToken, expiresAt })
    },
  })
}
