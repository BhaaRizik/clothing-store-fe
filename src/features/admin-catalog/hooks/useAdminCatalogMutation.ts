import { useMutation, useQueryClient, type QueryKey } from '@tanstack/react-query'
import { useAdminSession, withAdminSession } from '@/features/admin'

type AdminCatalogMutationOptions<TVariables, TData> = {
  call: (variables: TVariables, accessToken: string) => Promise<TData>
  /** Queries holding what the write may have changed. */
  affects: (variables: TVariables) => QueryKey[]
}

/**
 * An admin catalog write. Not optimistic: the screens show the server's state. After a success the affected queries
 * are reloaded before the mutation settles (so forms and tables show the saved values together with the success
 * message). After a failure they are reloaded too, without waiting: a conflict (409) means the data changed
 * meanwhile, and a network or server failure leaves the outcome unknown.
 */
export function useAdminCatalogMutation<TVariables, TData = void>({ call, affects }: AdminCatalogMutationOptions<TVariables, TData>) {
  const queryClient = useQueryClient()
  const accessToken = useAdminSession()?.accessToken ?? null
  const reload = (variables: TVariables) =>
    Promise.all(affects(variables).map((queryKey) => queryClient.invalidateQueries({ queryKey })))

  return useMutation({
    mutationFn: (variables: TVariables) => {
      if (!accessToken) return Promise.reject(new Error('No admin session'))
      return withAdminSession(accessToken, (token) => call(variables, token))
    },
    onSuccess: (_data, variables) => reload(variables),
    onError: (_error, variables) => {
      void reload(variables)
    },
  })
}
