import { act, screen, waitFor } from '@testing-library/react'
import { afterEach, describe, expect, it } from 'vitest'
import { adminSessionStore } from '@/features/admin'
import { customerSessionStore } from '@/features/auth'
import { CUSTOMER_SESSION_STORAGE_KEY } from '@/features/auth/utils/customerSessionStorage'
import { ADMIN_TOKEN, adminProfile, signInAdmin } from '@/test/admin'
import { accountOrderPage, CUSTOMER_TOKEN, inOneHour, makeAccountOrder, signInCustomer } from '@/test/customer'
import { installFakeBackend, ok, problem, type Handler, type Reply } from '@/test/fakeBackend'
import { deferred } from '@/test/fixtures'
import { siteHeader } from '@/test/layout'
import { renderApp } from '@/test/renderApp'

const currentUrl = (router: ReturnType<typeof renderApp>['router']) =>
  `${router.state.location.pathname}${router.state.location.search}`

// Account items sit in the header next to the main navigation (they are utilities, not site sections).
const header = siteHeader

function backend(routes: Record<string, Handler> = {}) {
  return installFakeBackend({
    'GET /cart': () => problem(404, 'CART_NOT_FOUND'),
    'GET /categories': () => ok([]),
    'GET /account/orders': () => accountOrderPage([makeAccountOrder()]),
    'GET /admin/me': () => ok(adminProfile),
    ...routes,
  })
}

describe('customer account routes', () => {
  afterEach(() => {
    customerSessionStore.clear()
    adminSessionStore.clear()
  })

  it('sends a signed-out visitor to sign in, remembering the page, without requesting account data', async () => {
    const api = backend()
    const { router } = renderApp('/account/orders?page=2')

    expect(await screen.findByRole('heading', { level: 1, name: 'Sign in' })).toBeInTheDocument()
    expect(currentUrl(router)).toBe('/sign-in?redirect=%2Faccount%2Forders%3Fpage%3D2')
    expect(api.requestsTo('GET /account/orders')).toHaveLength(0)
  })

  it('treats an expired stored session as signed out', async () => {
    localStorage.setItem(
      CUSTOMER_SESSION_STORAGE_KEY,
      JSON.stringify({ accessToken: CUSTOMER_TOKEN, expiresAt: new Date(Date.now() - 1000).toISOString() }),
    )
    backend()
    const { router } = renderApp('/account/orders')

    expect(await screen.findByRole('heading', { level: 1, name: 'Sign in' })).toBeInTheDocument()
    expect(router.state.location.pathname).toBe('/sign-in')
  })

  it.each([
    ['/sign-in', '/account/orders'],
    ['/register', '/account/orders'],
    ['/sign-in?redirect=%2Fcheckout', '/checkout'],
    ['/register?redirect=%2Fcheckout', '/checkout'],
    ['/sign-in?redirect=https%3A%2F%2Fevil.com', '/account/orders'],
    ['/register?redirect=%2F%2Fevil.com', '/account/orders'],
    ['/sign-in?redirect=%2Fadmin', '/account/orders'],
    ['/account', '/account/orders'],
  ])('sends a signed-in customer from %s to %s', async (url, expected) => {
    signInCustomer()
    backend({ 'GET /checkout/options': () => problem(500, 'HTTP_500') })
    const { router } = renderApp(url)

    await screen.findByRole('heading', { level: 1 })
    expect(router.state.location.pathname).toBe(expected)
  })

  it('shows "Sign in" in the header when signed out, and "My orders" with "Sign out" when signed in', async () => {
    backend()
    const { router } = renderApp('/categories')

    await screen.findByRole('navigation', { name: 'Main' })
    const signIn = await header().findByRole('link', { name: 'Sign in' })
    expect(signIn).toHaveAttribute('href', '/sign-in')
    expect(header().queryByRole('link', { name: 'My orders' })).not.toBeInTheDocument()
    expect(header().queryByRole('button', { name: 'Sign out' })).not.toBeInTheDocument()

    act(() => signInCustomer())

    expect(await header().findByRole('link', { name: 'My orders' })).toHaveAttribute('href', '/account/orders')
    expect(header().getByRole('button', { name: 'Sign out' })).toBeInTheDocument()
    expect(header().queryByRole('link', { name: 'Sign in' })).not.toBeInTheDocument()
    expect(router.state.location.pathname).toBe('/categories')
  })

  it('signs out from the header: the session is removed and the customer lands on the home page', async () => {
    signInCustomer()
    backend({ 'GET /promotions': () => ok([]), 'GET /products': () => ok({ items: [], page: 0, size: 8, totalItems: 0, totalPages: 0 }) })
    const { router, user, queryClient } = renderApp('/account/orders')
    expect(await screen.findByRole('heading', { level: 1, name: 'My orders' })).toBeInTheDocument()
    expect(await screen.findByRole('link', { name: 'Order CS-20261204-ABC123' })).toBeInTheDocument()

    await user.click(header().getByRole('button', { name: 'Sign out' }))

    await waitFor(() => expect(router.state.location.pathname).toBe('/'))
    expect(customerSessionStore.get()).toBeNull()
    expect(localStorage.getItem(CUSTOMER_SESSION_STORAGE_KEY)).toBeNull()
    expect(queryClient.getQueryCache().findAll({ queryKey: ['customer'] })).toHaveLength(0)
    expect(await header().findByRole('link', { name: 'Sign in' })).toBeInTheDocument()
  })

  it('ends the session and asks to sign in again, returning to the page, when the token is rejected (401)', async () => {
    signInCustomer()
    backend({ 'GET /account/orders': () => problem(401, 'AUTHENTICATION_REQUIRED') })
    const { router } = renderApp('/account/orders')

    expect(await screen.findByRole('heading', { level: 1, name: 'Sign in' })).toBeInTheDocument()
    expect(currentUrl(router)).toBe('/sign-in?redirect=%2Faccount%2Forders')
    expect(customerSessionStore.get()).toBeNull()
  })

  it('asks to sign in when another tab signs out while an account page is open', async () => {
    signInCustomer()
    backend()
    const { router } = renderApp('/account/orders')
    expect(await screen.findByRole('heading', { level: 1, name: 'My orders' })).toBeInTheDocument()

    act(() => {
      localStorage.removeItem(CUSTOMER_SESSION_STORAGE_KEY)
      window.dispatchEvent(new StorageEvent('storage', { key: CUSTOMER_SESSION_STORAGE_KEY, newValue: null }))
    })

    expect(await screen.findByRole('heading', { level: 1, name: 'Sign in' })).toBeInTheDocument()
    expect(currentUrl(router)).toBe('/sign-in?redirect=%2Faccount%2Forders')
  })

  it('never shows the previous customer\'s orders after A signs out and B signs in', async () => {
    const ordersOf: Handler = ({ request }) =>
      request.authorization === 'Bearer token-a'
        ? accountOrderPage([makeAccountOrder({ orderNumber: 'CS-A-0001' })])
        : accountOrderPage([makeAccountOrder({ orderNumber: 'CS-B-0001' })])
    backend({ 'GET /account/orders': ordersOf, 'GET /promotions': () => ok([]) })
    signInCustomer('token-a')
    const { router, user } = renderApp('/account/orders')
    expect(await screen.findByRole('link', { name: 'Order CS-A-0001' })).toBeInTheDocument()

    await user.click(header().getByRole('button', { name: 'Sign out' }))
    await waitFor(() => expect(router.state.location.pathname).toBe('/'))
    act(() => signInCustomer('token-b'))
    await act(() => router.navigate('/account/orders'))

    expect(screen.queryByRole('link', { name: 'Order CS-A-0001' })).not.toBeInTheDocument()
    expect(await screen.findByRole('link', { name: 'Order CS-B-0001' })).toBeInTheDocument()
    expect(screen.queryByRole('link', { name: 'Order CS-A-0001' })).not.toBeInTheDocument()
  })

  it('never shows the previous customer\'s orders when another tab switches the account', async () => {
    const pendingB = deferred<Reply>()
    const ordersOf: Handler = ({ request }) =>
      request.authorization === 'Bearer token-a' ? accountOrderPage([makeAccountOrder({ orderNumber: 'CS-A-0001' })]) : pendingB.promise
    const api = backend({ 'GET /account/orders': ordersOf })
    signInCustomer('token-a')
    renderApp('/account/orders')
    expect(await screen.findByRole('link', { name: 'Order CS-A-0001' })).toBeInTheDocument()

    act(() => {
      localStorage.setItem(CUSTOMER_SESSION_STORAGE_KEY, JSON.stringify({ accessToken: 'token-b', expiresAt: inOneHour() }))
      window.dispatchEvent(new StorageEvent('storage', { key: CUSTOMER_SESSION_STORAGE_KEY }))
    })

    // While B's orders load, A's are already gone.
    expect(screen.queryByRole('link', { name: 'Order CS-A-0001' })).not.toBeInTheDocument()
    expect(await screen.findByRole('status')).toHaveTextContent('Loading your orders')
    pendingB.resolve(accountOrderPage([makeAccountOrder({ orderNumber: 'CS-B-0001' })]))
    expect(await screen.findByRole('link', { name: 'Order CS-B-0001' })).toBeInTheDocument()
    expect(screen.queryByRole('link', { name: 'Order CS-A-0001' })).not.toBeInTheDocument()
    expect(api.requestsTo('GET /account/orders').at(-1)?.authorization).toBe('Bearer token-b')
  })

  it('clamps ?page= to the backend maximum page index', async () => {
    signInCustomer()
    const api = backend({ 'GET /account/orders': () => accountOrderPage([], { page: 10_000, totalItems: 1, totalPages: 1 }) })
    renderApp('/account/orders?page=20000')

    expect(await screen.findByRole('heading', { name: 'This page has no orders' })).toBeInTheDocument()
    expect(api.requestsTo('GET /account/orders')[0]?.params).toEqual({ page: 10_000, size: 20 })
  })

  it('sends only the customer token to account endpoints and only the admin token to admin endpoints', async () => {
    signInCustomer()
    signInAdmin()
    const api = backend()
    renderApp('/account/orders')
    expect(await screen.findByRole('link', { name: 'Order CS-20261204-ABC123' })).toBeInTheDocument()

    expect(api.requestsTo('GET /account/orders')[0]?.authorization).toBe(`Bearer ${CUSTOMER_TOKEN}`)
    expect(api.requestsTo('GET /cart').every((request) => request.authorization === null)).toBe(true)
  })

  it('sends the admin token, never the customer token, to the admin area', async () => {
    customerSessionStore.set({ accessToken: CUSTOMER_TOKEN, expiresAt: inOneHour() })
    signInAdmin()
    const api = backend()
    renderApp('/admin')

    expect(await screen.findByRole('heading', { level: 1, name: 'Store administration' })).toBeInTheDocument()
    expect(api.requestsTo('GET /admin/me')[0]?.authorization).toBe(`Bearer ${ADMIN_TOKEN}`)
  })
})
