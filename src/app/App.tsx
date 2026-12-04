import { RouterProvider } from 'react-router/dom'
import { AppProviders } from './providers/AppProviders'
import { createQueryClient } from './providers/queryClient'
import { createRouter } from './router/router'

// One query cache and one router for the app's lifetime, created once (not per render, nor twice under StrictMode):
// route loaders and components share the cache.
const queryClient = createQueryClient()
const router = createRouter(queryClient)

export function App() {
  return (
    <AppProviders queryClient={queryClient}>
      <RouterProvider router={router} />
    </AppProviders>
  )
}
