import type { QueryClient } from '@tanstack/react-query'
import { redirect, type RouteObject } from 'react-router'
import { RootLayout } from '../layouts/RootLayout'
import { NotFoundPage } from '../pages/NotFoundPage'
import { PageLoading } from '../pages/PageLoading'
import { RouteErrorPage } from '../pages/RouteErrorPage'

/**
 * The app's route table. Route loaders share `queryClient` with the components, so data a loader fetched
 * (e.g. the signed-in admin) is read from the same cache.
 */
export const createRoutes = (queryClient: QueryClient): RouteObject[] => [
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
            lazy: async () => ({ Component: (await import('@/features/catalog/pages')).CategoryProductsPage }),
          },
          {
            path: 'products',
            lazy: async () => ({ Component: (await import('@/features/catalog/pages')).ProductSearchPage }),
          },
          {
            path: 'products/:slug',
            lazy: async () => ({ Component: (await import('@/features/product-details')).ProductDetailsPage }),
          },
          {
            path: 'cart',
            lazy: async () => ({ Component: (await import('@/features/cart/pages')).CartPage }),
          },
          {
            path: 'checkout',
            lazy: async () => ({ Component: (await import('@/features/checkout/routes')).CheckoutPage }),
          },
          {
            // Page of the simulated payment provider; a real provider hosts its own page elsewhere.
            path: 'checkout/mock-payment/:providerPaymentId',
            lazy: async () => ({ Component: (await import('@/features/checkout/routes')).MockPaymentPage }),
          },
          {
            // Where the payment provider sends the customer back.
            path: 'checkout/result/:paymentId',
            lazy: async () => ({ Component: (await import('@/features/checkout/routes')).PaymentResultPage }),
          },
          {
            path: 'orders/:orderNumber',
            lazy: async () => ({ Component: (await import('@/features/orders/pages')).OrderConfirmationPage }),
          },
          {
            path: 'sign-in',
            lazy: async () => {
              const { SignInPage, createGuestOnlyLoader } = await import('@/features/auth/routes')
              return { Component: SignInPage, loader: createGuestOnlyLoader(queryClient) }
            },
          },
          {
            path: 'register',
            lazy: async () => {
              const { RegisterPage, createGuestOnlyLoader } = await import('@/features/auth/routes')
              return { Component: RegisterPage, loader: createGuestOnlyLoader(queryClient) }
            },
          },
          {
            // Guard: nothing below renders, and no account data is requested, without a valid customer session.
            path: 'account',
            lazy: async () => {
              const { CustomerSessionGuard, createAccountGuardLoader } = await import('@/features/auth/routes')
              return { Component: CustomerSessionGuard, loader: createAccountGuardLoader(queryClient) }
            },
            children: [
              { index: true, loader: () => redirect('/account/orders') },
              {
                path: 'orders',
                lazy: async () => ({ Component: (await import('@/features/account/routes')).MyOrdersPage }),
              },
              {
                path: 'orders/:orderNumber',
                lazy: async () => ({ Component: (await import('@/features/account/routes')).AccountOrderPage }),
              },
              { path: '*', Component: NotFoundPage },
            ],
          },
          { path: '*', Component: NotFoundPage },
        ],
      },
    ],
  },
  {
    // The admin area has its own layout (no storefront navigation or cart).
    path: '/admin',
    lazy: async () => ({ Component: (await import('../layouts/AdminLayout')).AdminLayout }),
    hydrateFallbackElement: <PageLoading />,
    children: [
      {
        errorElement: <RouteErrorPage />,
        children: [
          {
            path: 'login',
            lazy: async () => {
              const { AdminLoginPage, createAdminLoginLoader } = await import('@/features/admin/routes')
              return { Component: AdminLoginPage, loader: createAdminLoginLoader(queryClient) }
            },
          },
          {
            // Guard: nothing below renders, and no admin data is requested, without a valid admin session.
            lazy: async () => {
              const { AdminSessionGuard, createAdminGuardLoader } = await import('@/features/admin/routes')
              return { Component: AdminSessionGuard, loader: createAdminGuardLoader(queryClient) }
            },
            children: [
              {
                index: true,
                lazy: async () => ({ Component: (await import('@/features/admin/routes')).AdminHomePage }),
              },
              {
                path: 'orders',
                lazy: async () => ({ Component: (await import('@/features/admin-orders/routes')).AdminOrdersPage }),
              },
              {
                path: 'orders/:orderNumber',
                lazy: async () => ({ Component: (await import('@/features/admin-orders/routes')).AdminOrderDetailsPage }),
              },
              {
                path: 'categories',
                lazy: async () => ({ Component: (await import('@/features/admin-catalog/routes')).AdminCategoriesPage }),
              },
              {
                path: 'products',
                lazy: async () => ({ Component: (await import('@/features/admin-catalog/routes')).AdminProductsPage }),
              },
              {
                path: 'products/new',
                lazy: async () => ({ Component: (await import('@/features/admin-catalog/routes')).AdminProductCreatePage }),
              },
              {
                path: 'products/:id',
                lazy: async () => ({ Component: (await import('@/features/admin-catalog/routes')).AdminProductEditPage }),
              },
              { path: '*', Component: NotFoundPage },
            ],
          },
        ],
      },
    ],
  },
]
