import type { RouteObject } from 'react-router'
import { RootLayout } from '../layouts/RootLayout'
import { NotFoundPage } from '../pages/NotFoundPage'
import { PageLoading } from '../pages/PageLoading'
import { RouteErrorPage } from '../pages/RouteErrorPage'

export const routes: RouteObject[] = [
  {
    path: '/',
    Component: RootLayout,
    hydrateFallbackElement: <PageLoading />,
    children: [
      {
        // Pathless boundary keeps the header/footer visible when a page fails.
        errorElement: <RouteErrorPage />,
        children: [
          {
            index: true,
            lazy: async () => ({ Component: (await import('@/features/home')).HomePage }),
          },
          {
            path: 'categories',
            lazy: async () => ({ Component: (await import('@/features/categories')).CategoryListPage }),
          },
          {
            path: 'categories/:slug',
            lazy: async () => ({ Component: (await import('@/features/catalog')).CategoryProductsPage }),
          },
          {
            path: 'products/:slug',
            lazy: async () => ({ Component: (await import('@/features/product-details')).ProductDetailsPage }),
          },
          {
            path: 'cart',
            lazy: async () => ({ Component: (await import('@/features/cart/pages')).CartPage }),
          },
          { path: '*', Component: NotFoundPage },
        ],
      },
    ],
  },
]
