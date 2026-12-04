import type { QueryClient } from '@tanstack/react-query'
import { createBrowserRouter } from 'react-router'
import { createRoutes } from './routes'

export const createRouter = (queryClient: QueryClient) => createBrowserRouter(createRoutes(queryClient))
