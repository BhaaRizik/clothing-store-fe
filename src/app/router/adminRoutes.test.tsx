import { act, screen, waitFor, within } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { adminSessionStore } from '@/features/admin'
import { ADMIN_EMAIL, ADMIN_TOKEN, adminProfile, signInAdmin } from '@/test/admin'
import { installFakeBackend, ok, problem, type Reply } from '@/test/fakeBackend'
import { makeCategory } from '@/test/fixtures'
import { installLocalizedStore } from '@/test/localizedStore'
import { renderApp } from '@/test/renderApp'
import { ADMIN_SESSION_STORAGE_KEY } from '@/features/admin/utils/adminSessionStorage'

const currentUrl = (router: ReturnType<typeof renderApp>['router']) =>
  `${router.state.location.pathname}${router.state.location.search}`

describe('admin area guard', () => {
  afterEach(() => adminSessionStore.clear())

  it('sends a visitor without a session to the login page and requests no admin data', async () => {
    const backend = installFakeBackend({ 'GET /admin/me': () => ok(adminProfile) })
    const { router } = renderApp('/admin')

    expect(await screen.findByRole('heading', { level: 1, name: 'Admin sign in' })).toBeInTheDocument()
    expect(currentUrl(router)).toBe('/admin/login?redirectTo=%2Fadmin')
    expect(backend.requestsTo('GET /admin/me')).toHaveLength(0)
    // The admin area has no storefront navigation or cart.
    expect(screen.queryByRole('navigation', { name: 'Main' })).not.toBeInTheDocument()
    expect(screen.queryByRole('link', { name: /Cart/ })).not.toBeInTheDocument()
    expect(screen.getByRole('combobox', { name: 'Language' })).toBeInTheDocument()
  })

  it('treats an expired stored session as no session', async () => {
    sessionStorage.setItem(
      ADMIN_SESSION_STORAGE_KEY,
      JSON.stringify({ accessToken: ADMIN_TOKEN, expiresAt: new Date(Date.now() - 1000).toISOString() }),
    )
    const backend = installFakeBackend({ 'GET /admin/me': () => ok(adminProfile) })
    const { router } = renderApp('/admin')

    expect(await screen.findByRole('heading', { level: 1, name: 'Admin sign in' })).toBeInTheDocument()
    expect(currentUrl(router)).toBe('/admin/login?redirectTo=%2Fadmin')
    expect(backend.requestsTo('GET /admin/me')).toHaveLength(0)
  })

  it('shows the admin home to a signed-in admin, sending the token as a bearer credential', async () => {
    signInAdmin()
    const backend = installFakeBackend({ 'GET /admin/me': () => ok(adminProfile) })
    renderApp('/admin')

    expect(await screen.findByRole('heading', { level: 1, name: 'Store administration' })).toBeInTheDocument()
    expect(screen.getByText(`Signed in as ${ADMIN_EMAIL}`)).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Sign out' })).toBeInTheDocument()
    const [request] = backend.requestsTo('GET /admin/me')
    expect(request?.authorization).toBe(`Bearer ${ADMIN_TOKEN}`)
  })

  it('ends the session and asks to sign in again when the token is rejected (401)', async () => {
    signInAdmin()
    installFakeBackend({ 'GET /admin/me': () => problem(401, 'AUTHENTICATION_REQUIRED') })
    const { router } = renderApp('/admin')

    expect(await screen.findByRole('heading', { level: 1, name: 'Admin sign in' })).toBeInTheDocument()
    expect(currentUrl(router)).toBe('/admin/login?redirectTo=%2Fadmin')
    expect(adminSessionStore.get()).toBeNull()
    expect(sessionStorage.getItem(ADMIN_SESSION_STORAGE_KEY)).toBeNull()
  })

  it('ends the session when the token is not an admin token (403)', async () => {
    signInAdmin()
    installFakeBackend({ 'GET /admin/me': () => problem(403, 'ACCESS_DENIED') })
    const { router } = renderApp('/admin')

    expect(await screen.findByRole('heading', { level: 1, name: 'Admin sign in' })).toBeInTheDocument()
    expect(router.state.location.pathname).toBe('/admin/login')
    expect(adminSessionStore.get()).toBeNull()
    expect(screen.queryByText(/Signed in as/)).not.toBeInTheDocument()
  })

  it('shows the route error for other failures, keeping the session', async () => {
    signInAdmin()
    installFakeBackend({ 'GET /admin/me': () => problem(500, 'INTERNAL_ERROR') })
    renderApp('/admin')

    expect(await screen.findByRole('heading', { level: 1, name: 'Something went wrong' })).toBeInTheDocument()
    expect(adminSessionStore.get()?.accessToken).toBe(ADMIN_TOKEN)
  })

  it('also guards unknown admin pages', async () => {
    const backend = installFakeBackend({})
    const { router } = renderApp('/admin/unknown?tab=1')

    await waitFor(() => expect(router.state.location.pathname).toBe('/admin/login'))
    expect(router.state.location.search).toBe('?redirectTo=%2Fadmin%2Funknown%3Ftab%3D1')
    expect(backend.sent).toHaveLength(0)
  })

  it('signs out: drops the session and cached admin data, then shows the login page', async () => {
    signInAdmin()
    installFakeBackend({ 'GET /admin/me': () => ok(adminProfile) })
    const { router, user, queryClient } = renderApp('/admin')

    await user.click(await screen.findByRole('button', { name: 'Sign out' }))

    expect(await screen.findByRole('heading', { level: 1, name: 'Admin sign in' })).toBeInTheDocument()
    expect(currentUrl(router)).toBe('/admin/login')
    expect(adminSessionStore.get()).toBeNull()
    expect(sessionStorage.getItem(ADMIN_SESSION_STORAGE_KEY)).toBeNull()
    // No admin data is left in the cache (the header may keep an idle, empty query entry).
    for (const query of queryClient.getQueryCache().findAll({ queryKey: ['admin'] })) expect(query.state.data).toBeUndefined()
    expect(screen.queryByRole('button', { name: 'Sign out' })).not.toBeInTheDocument()
  })

  it('asks to sign in again when the session ends while an admin page is open', async () => {
    signInAdmin()
    installFakeBackend({ 'GET /admin/me': () => ok(adminProfile) })
    const { router } = renderApp('/admin')
    await screen.findByRole('heading', { level: 1, name: 'Store administration' })

    // What an admin call answered with 401 does.
    act(() => adminSessionStore.clear(ADMIN_TOKEN))

    expect(await screen.findByRole('heading', { level: 1, name: 'Admin sign in' })).toBeInTheDocument()
    expect(currentUrl(router)).toBe('/admin/login?redirectTo=%2Fadmin')
  })

  it('AC-10: after signing out, /admin (typed or via history back) shows the login page without requesting admin data', async () => {
    signInAdmin()
    const backend = installFakeBackend({ 'GET /admin/me': () => ok(adminProfile) })
    const { router, user } = renderApp('/admin')
    await screen.findByRole('heading', { level: 1, name: 'Store administration' })
    // A second admin entry in the history, so "back" returns to a signed-in page after signing out.
    await act(() => router.navigate('/admin?view=summary'))
    await user.click(screen.getByRole('button', { name: 'Sign out' }))
    await screen.findByRole('heading', { level: 1, name: 'Admin sign in' })
    const requestsBefore = backend.requestsTo('GET /admin/me').length

    await act(() => router.navigate(-1))
    await waitFor(() => expect(currentUrl(router)).toBe('/admin/login?redirectTo=%2Fadmin'))
    expect(screen.getByRole('heading', { level: 1, name: 'Admin sign in' })).toBeInTheDocument()

    await act(() => router.navigate('/admin'))
    await waitFor(() => expect(currentUrl(router)).toBe('/admin/login?redirectTo=%2Fadmin'))
    expect(screen.queryByText(/Signed in as/)).not.toBeInTheDocument()
    expect(backend.requestsTo('GET /admin/me')).toHaveLength(requestsBefore)
  })

  it('AC-8: an admin request answered with 401 while a page is open ends the session and asks to sign in again', async () => {
    signInAdmin()
    let meReply: Reply = ok(adminProfile)
    const backend = installFakeBackend({ 'GET /admin/me': () => meReply })
    const { router, queryClient } = renderApp('/admin?view=summary')
    await screen.findByRole('heading', { level: 1, name: 'Store administration' })

    meReply = problem(401, 'AUTHENTICATION_REQUIRED')
    // The open page's admin query refetches (as it does when stale) and the token is now rejected.
    await act(() => queryClient.invalidateQueries({ queryKey: ['admin'] }))

    expect(await screen.findByRole('heading', { level: 1, name: 'Admin sign in' })).toBeInTheDocument()
    expect(currentUrl(router)).toBe('/admin/login?redirectTo=%2Fadmin%3Fview%3Dsummary')
    expect(backend.requestsTo('GET /admin/me').at(-1)?.authorization).toBe(`Bearer ${ADMIN_TOKEN}`)
    expect(adminSessionStore.get()).toBeNull()
    expect(sessionStorage.getItem(ADMIN_SESSION_STORAGE_KEY)).toBeNull()
  })

  it('ends the session at expiresAt while a page stays open, without any admin request', async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true })
    try {
      adminSessionStore.set({ accessToken: ADMIN_TOKEN, expiresAt: new Date(Date.now() + 60_000).toISOString() })
      const backend = installFakeBackend({ 'GET /admin/me': () => ok(adminProfile) })
      const { router, queryClient } = renderApp('/admin')
      await screen.findByRole('heading', { level: 1, name: 'Store administration' })
      // The test client has staleTime 0, so mounting the page refetches /admin/me; that request can still be on its
      // way to the fake backend when the heading appears (slow machines). Count only once nothing is in flight.
      await waitFor(() => expect(queryClient.isFetching()).toBe(0))
      const requestsBefore = backend.sent.length

      await act(() => vi.advanceTimersByTimeAsync(60_000))

      expect(await screen.findByRole('heading', { level: 1, name: 'Admin sign in' })).toBeInTheDocument()
      expect(currentUrl(router)).toBe('/admin/login?redirectTo=%2Fadmin')
      expect(screen.queryByText(/Signed in as/)).not.toBeInTheDocument()
      expect(sessionStorage.getItem(ADMIN_SESSION_STORAGE_KEY)).toBeNull()
      expect(backend.sent).toHaveLength(requestsBefore)
    } finally {
      vi.useRealTimers()
    }
  })

  it('sends a signed-in admin from the login page to the admin home', async () => {
    signInAdmin()
    installFakeBackend({ 'GET /admin/me': () => ok(adminProfile) })
    const { router } = renderApp('/admin/login?redirectTo=%2Fcart')

    expect(await screen.findByRole('heading', { level: 1, name: 'Store administration' })).toBeInTheDocument()
    expect(currentUrl(router)).toBe('/admin')
  })
})

describe('storefront requests', () => {
  afterEach(() => adminSessionStore.clear())

  it('never carry the admin token, even while an admin is signed in', async () => {
    signInAdmin()
    const backend = installFakeBackend({ 'GET /categories': () => ok([makeCategory()]) })
    renderApp('/categories')

    expect(await within(await screen.findByRole('main')).findByRole('link', { name: 'Women' })).toBeInTheDocument()
    const requests = backend.requestsTo('GET /categories')
    expect(requests.length).toBeGreaterThan(0)
    for (const request of requests) expect(request.authorization).toBeNull()
  })

  it('cart requests (create, add, read) never carry the admin token, even while an admin is signed in', async () => {
    signInAdmin()
    const store = installLocalizedStore()
    const { user, router } = renderApp('/products/linen-shirt')

    await user.click(await screen.findByRole('radio', { name: 'White' }))
    await user.click(screen.getByRole('radio', { name: 'M' }))
    await user.click(screen.getByRole('button', { name: 'Add to cart' }))
    await waitFor(() => expect(store.requestsTo('POST /cart/items')).toHaveLength(1))
    await act(() => router.navigate('/cart'))
    await waitFor(() => expect(store.requestsTo('GET /cart').length).toBeGreaterThan(0))

    const cartRequests = store.sent.filter((request) => request.url.startsWith('/cart'))
    expect(cartRequests.map((request) => `${request.method} ${request.url}`)).toEqual(
      expect.arrayContaining(['POST /cart', 'POST /cart/items', 'GET /cart']),
    )
    for (const request of store.sent) expect(request.authorization).toBeNull()
  })
})
