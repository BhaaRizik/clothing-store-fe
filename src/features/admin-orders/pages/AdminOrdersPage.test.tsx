import { act, screen, waitFor, within } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { adminSessionStore } from '@/features/admin'
import { i18n } from '@/shared/i18n/i18n'
import { ADMIN_TOKEN, adminProfile, signInAdmin } from '@/test/admin'
import { ADMIN_ORDER_NUMBER, makeAdminOrderPage, makeAdminOrderSummary } from '@/test/adminOrders'
import { installFakeBackend, ok, problem, type Handler } from '@/test/fakeBackend'
import { countH1 } from '@/test/fixtures'
import { renderApp } from '@/test/renderApp'

const LIST = 'GET /admin/orders'

const currentUrl = (router: ReturnType<typeof renderApp>['router']) =>
  `${router.state.location.pathname}${router.state.location.search}`

const secondOrder = makeAdminOrderSummary({
  orderNumber: 'CS-20261207-XYZ789',
  createdAt: '2026-12-07T09:00:00Z',
  contactName: 'Omar Haddad',
  fulfillmentMethod: 'PICKUP',
  itemCount: 1,
  total: { amount: '89.90', currency: 'ILS' },
  fulfillmentStatus: 'READY_FOR_PICKUP',
})

function setup(list: Handler, url = '/admin/orders') {
  signInAdmin()
  const backend = installFakeBackend({ 'GET /admin/me': () => ok(adminProfile), [LIST]: list })
  return { backend, ...renderApp(url) }
}

describe('AdminOrdersPage', () => {
  afterEach(() => adminSessionStore.clear())

  it('lists orders in a table with translated method, payment and status, sending the admin token', async () => {
    const { backend } = setup(() => ok(makeAdminOrderPage([makeAdminOrderSummary(), secondOrder])))

    const table = await screen.findByRole('table', { name: 'Orders, sorted: Newest first' })
    expect(screen.getByRole('heading', { level: 1, name: 'Orders' })).toBeInTheDocument()
    expect(within(table).getAllByRole('columnheader').map((cell) => cell.textContent)).toEqual([
      'Order number',
      'Date',
      'Customer',
      'Method',
      'Items',
      'Total',
      'Payment',
      'Status',
    ])
    const [first, second] = within(table).getAllByRole('row').slice(1)
    expect(within(first!).getByRole('rowheader')).toHaveTextContent(ADMIN_ORDER_NUMBER)
    expect(first).toHaveTextContent('Dana Levi')
    expect(first).toHaveTextContent('Delivery')
    expect(first).toHaveTextContent('₪324.80')
    expect(first).toHaveTextContent('Paid')
    expect(first).toHaveTextContent('New')
    expect(second).toHaveTextContent('Pickup')
    expect(second).toHaveTextContent('Ready for pickup')
    expect(within(first!).getByRole('link', { name: ADMIN_ORDER_NUMBER })).toHaveAttribute('href', `/admin/orders/${ADMIN_ORDER_NUMBER}`)
    expect(screen.getByText('Orders found: 2')).toBeInTheDocument()
    expect(countH1()).toBe(1)

    const [request] = backend.requestsTo(LIST)
    expect(request?.authorization).toBe(`Bearer ${ADMIN_TOKEN}`)
    expect(request?.params).toEqual({ page: 0, size: 20, sort: 'newest' })
  })

  it('shows stacked cards instead of a table on narrow screens', async () => {
    vi.stubGlobal('matchMedia', (query: string) => ({
      matches: false,
      media: query,
      addEventListener: () => {},
      removeEventListener: () => {},
    }))
    try {
      setup(() => ok(makeAdminOrderPage([makeAdminOrderSummary()])))

      const cards = await screen.findByRole('list', { name: 'Orders, sorted: Newest first' })
      expect(screen.queryByRole('table')).not.toBeInTheDocument()
      const card = within(cards).getByRole('listitem')
      expect(within(card).getByRole('heading', { level: 3, name: ADMIN_ORDER_NUMBER })).toBeInTheDocument()
      expect(card).toHaveTextContent('Dana Levi')
      expect(card).toHaveTextContent('₪324.80')
    } finally {
      vi.unstubAllGlobals()
    }
  })

  it('applies filters through the URL and requests them, the dates covering whole local days', async () => {
    const { backend, router, user } = setup(() => ok(makeAdminOrderPage([makeAdminOrderSummary()])))
    await screen.findByRole('table')

    await user.selectOptions(screen.getByRole('combobox', { name: 'Status' }), 'Processing')
    await user.selectOptions(screen.getByRole('combobox', { name: 'Method' }), 'Delivery')
    await user.type(screen.getByRole('textbox', { name: 'Order number' }), 'cs-20261208-abc234')
    await user.type(screen.getByLabelText('From date'), '2026-12-01')
    await user.type(screen.getByLabelText('To date'), '2026-12-08')
    await user.selectOptions(screen.getByRole('combobox', { name: 'Sort by' }), 'Total: high to low')
    await user.click(screen.getByRole('button', { name: 'Apply filters' }))

    await waitFor(() =>
      expect(currentUrl(router)).toBe(
        '/admin/orders?status=PROCESSING&method=DELIVERY&orderNumber=CS-20261208-ABC234&from=2026-12-01&to=2026-12-08&sort=total_desc',
      ),
    )
    await waitFor(() =>
      expect(backend.requestsTo(LIST).at(-1)?.params).toEqual({
        page: 0,
        size: 20,
        sort: 'total_desc',
        fulfillmentStatus: 'PROCESSING',
        fulfillmentMethod: 'DELIVERY',
        orderNumber: 'CS-20261208-ABC234',
        createdFrom: new Date(2026, 11, 1).toISOString(),
        createdTo: new Date(2026, 11, 9).toISOString(),
      }),
    )
    // The form shows what is applied.
    expect(screen.getByRole('textbox', { name: 'Order number' })).toHaveValue('CS-20261208-ABC234')
  })

  it('rejects an invalid order number and date range before requesting anything', async () => {
    const { backend, router, user } = setup(() => ok(makeAdminOrderPage([makeAdminOrderSummary()])))
    await screen.findByRole('table')
    const requestsBefore = backend.requestsTo(LIST).length

    await user.type(screen.getByRole('textbox', { name: 'Order number' }), 'CS-123')
    await user.type(screen.getByLabelText('From date'), '2026-12-08')
    await user.type(screen.getByLabelText('To date'), '2026-12-01')
    await user.click(screen.getByRole('button', { name: 'Apply filters' }))

    const orderNumber = screen.getByRole('textbox', { name: 'Order number' })
    expect(await screen.findByText('Enter a full order number, for example CS-20261208-ABC234.')).toBeInTheDocument()
    expect(orderNumber).toHaveAttribute('aria-invalid', 'true')
    expect(orderNumber).toHaveAccessibleDescription(/Enter a full order number/)
    expect(orderNumber).toHaveFocus()
    expect(screen.getByLabelText('To date')).toHaveAccessibleDescription('The end date must be the same as or after the start date.')
    expect(currentUrl(router)).toBe('/admin/orders')
    expect(backend.requestsTo(LIST)).toHaveLength(requestsBefore)
  })

  it('pages with previous/next links kept in the URL', async () => {
    const { backend, user, router } = setup(({ request }) => {
      const page = Number(request.params?.page ?? 0)
      return ok(makeAdminOrderPage([makeAdminOrderSummary({ orderNumber: `CS-20261208-PAGE0${page}` })], { page, totalItems: 45, totalPages: 3 }))
    }, '/admin/orders?status=NEW')

    const pages = await screen.findByRole('navigation', { name: 'Pages' })
    expect(pages).toHaveTextContent('Page 1 of 3')
    expect(within(pages).queryByRole('link', { name: 'Previous page' })).not.toBeInTheDocument()
    await user.click(within(pages).getByRole('link', { name: 'Next page' }))

    await waitFor(() => expect(currentUrl(router)).toBe('/admin/orders?status=NEW&page=2'))
    expect(await screen.findByRole('link', { name: 'CS-20261208-PAGE01' })).toBeInTheDocument()
    expect(screen.getByRole('navigation', { name: 'Pages' })).toHaveTextContent('Page 2 of 3')
    expect(screen.getByRole('link', { name: 'Previous page' })).toHaveAttribute('href', '/admin/orders?status=NEW')
    expect(screen.getByRole('heading', { level: 2, name: 'Results' })).toHaveFocus()
    expect(backend.requestsTo(LIST).at(-1)?.params).toMatchObject({ page: 1, fulfillmentStatus: 'NEW' })
  })

  it('says there are no orders yet when the store has none', async () => {
    setup(() => ok(makeAdminOrderPage([])))

    expect(await screen.findByRole('heading', { name: 'No orders yet' })).toBeInTheDocument()
    expect(screen.queryByRole('link', { name: 'Clear filters' })).not.toBeInTheDocument()
  })

  it('offers to clear the filters when nothing matches them', async () => {
    const { router, user } = setup(
      ({ request }) => ok(makeAdminOrderPage(request.params?.fulfillmentMethod ? [] : [makeAdminOrderSummary()])),
      '/admin/orders?method=PICKUP&sort=oldest',
    )

    expect(await screen.findByRole('heading', { name: 'No orders match these filters' })).toBeInTheDocument()
    await user.click(screen.getByRole('link', { name: 'Clear filters' }))

    await waitFor(() => expect(currentUrl(router)).toBe('/admin/orders?sort=oldest'))
    expect(await screen.findByRole('table')).toBeInTheDocument()
    expect(screen.getByRole('combobox', { name: 'Method' })).toHaveValue('')
  })

  it('shows an error with retry when the orders cannot be loaded', async () => {
    let calls = 0
    const { user } = setup(() => (++calls === 1 ? problem(500, 'INTERNAL_ERROR') : ok(makeAdminOrderPage([makeAdminOrderSummary()]))))

    const alert = await screen.findByRole('alert')
    expect(alert).toHaveTextContent("We couldn't load the orders")
    await user.click(within(alert).getByRole('button', { name: 'Try again' }))

    expect(await screen.findByRole('table')).toBeInTheDocument()
  })

  it('says a page past the end has no orders and links to the first page', async () => {
    const { router, user } = setup(
      ({ request }) =>
        Number(request.params?.page) === 0
          ? ok(makeAdminOrderPage([makeAdminOrderSummary()], { totalItems: 1, totalPages: 1 }))
          : ok(makeAdminOrderPage([], { page: Number(request.params?.page), totalItems: 1, totalPages: 1 })),
      '/admin/orders?status=NEW&page=5',
    )

    expect(await screen.findByRole('heading', { name: 'This page has no orders' })).toBeInTheDocument()
    expect(screen.queryByRole('table')).not.toBeInTheDocument()
    await user.click(screen.getByRole('link', { name: 'Go to the first page' }))

    await waitFor(() => expect(currentUrl(router)).toBe('/admin/orders?status=NEW'))
    expect(await screen.findByRole('table')).toBeInTheDocument()
  })

  it('keeps the loaded orders with a notice when a refresh fails', async () => {
    let calls = 0
    const { queryClient } = setup(() => (++calls === 1 ? ok(makeAdminOrderPage([makeAdminOrderSummary()])) : problem(500, 'INTERNAL_ERROR')))
    await screen.findByRole('table')

    await act(() => queryClient.refetchQueries({ queryKey: ['admin', 'orders'] }))

    expect(await screen.findByText("We couldn't refresh this page. Showing the last loaded information.")).toBeInTheDocument()
    expect(screen.getByRole('link', { name: ADMIN_ORDER_NUMBER })).toBeInTheDocument()
    expect(screen.queryByRole('alert')).not.toBeInTheDocument()
  })

  it('never shows the customer email or phone in the list, even if the backend sends them', async () => {
    setup(() =>
      ok(
        makeAdminOrderPage([
          { ...makeAdminOrderSummary(), email: 'dana@example.com', phone: '+972 50 123 4567', contactEmail: 'dana@example.com' } as never,
        ]),
      ),
    )

    const table = await screen.findByRole('table')
    expect(table).toHaveTextContent('Dana Levi')
    expect(document.body).not.toHaveTextContent('dana@example.com')
    expect(document.body).not.toHaveTextContent('+972 50 123 4567')
  })

  it('renders in Arabic, right to left, with Western digits and translated labels', async () => {
    await act(() => i18n.changeLanguage('ar'))
    setup(() => ok(makeAdminOrderPage([makeAdminOrderSummary(), secondOrder], { totalItems: 45, totalPages: 3 })))

    const table = await screen.findByRole('table', { name: 'الطلبات، الترتيب: الأحدث أولًا' })
    expect(document.documentElement).toHaveAttribute('dir', 'rtl')
    expect(document.documentElement).toHaveAttribute('lang', 'ar')
    expect(screen.getByRole('heading', { level: 1, name: 'الطلبات' })).toBeInTheDocument()
    const [first, second] = within(table).getAllByRole('row').slice(1)
    expect(first).toHaveTextContent('جديد')
    expect(first).toHaveTextContent('توصيل')
    expect(first).toHaveTextContent('مدفوع')
    expect(second).toHaveTextContent('جاهز للاستلام')
    expect(within(first!).getByRole('link', { name: ADMIN_ORDER_NUMBER })).toBeInTheDocument()
    expect(screen.getByRole('navigation', { name: 'الصفحات' })).toHaveTextContent('الصفحة 1 من 3')
    expect(table.textContent).not.toMatch(/[٠-٩۰-۹]/)
    expect(screen.getByRole('combobox', { name: 'الحالة' })).toBeInTheDocument()
  })

  it('links from the admin navigation and the admin home', async () => {
    const { user, router } = setup(() => ok(makeAdminOrderPage([makeAdminOrderSummary()])), '/admin')

    await user.click(await screen.findByRole('link', { name: 'Manage orders' }))
    expect(await screen.findByRole('heading', { level: 1, name: 'Orders' })).toBeInTheDocument()
    const nav = screen.getByRole('navigation', { name: 'Admin' })
    expect(within(nav).getByRole('link', { name: 'Orders' })).toHaveAttribute('aria-current', 'page')
    expect(router.state.location.pathname).toBe('/admin/orders')
  })
})

describe('admin order list access', () => {
  afterEach(() => adminSessionStore.clear())

  it('sends a visitor without an admin session to the login page and requests no orders', async () => {
    const backend = installFakeBackend({ 'GET /admin/me': () => ok(adminProfile), [LIST]: () => ok(makeAdminOrderPage([])) })
    const { router } = renderApp('/admin/orders?status=NEW')

    expect(await screen.findByRole('heading', { level: 1, name: 'Admin sign in' })).toBeInTheDocument()
    expect(currentUrl(router)).toBe('/admin/login?redirectTo=%2Fadmin%2Forders%3Fstatus%3DNEW')
    expect(backend.sent).toHaveLength(0)
    expect(screen.queryByRole('navigation', { name: 'Admin' })).not.toBeInTheDocument()
  })

  it('ends the session and asks to sign in again when the order list answers 401', async () => {
    const { router } = setup(() => problem(401, 'AUTHENTICATION_REQUIRED'))

    expect(await screen.findByRole('heading', { level: 1, name: 'Admin sign in' })).toBeInTheDocument()
    expect(currentUrl(router)).toBe('/admin/login?redirectTo=%2Fadmin%2Forders')
    expect(adminSessionStore.get()).toBeNull()
  })

  it('shows an error but keeps the session when the list answers 403 ACCESS_DENIED', async () => {
    const { router } = setup(() => problem(403, 'ACCESS_DENIED'))

    const alert = await screen.findByRole('alert')
    expect(alert).toHaveTextContent("We couldn't load the orders")
    expect(within(alert).getByRole('button', { name: 'Try again' })).toBeInTheDocument()
    expect(screen.queryByRole('table')).not.toBeInTheDocument()
    expect(adminSessionStore.get()?.accessToken).toBe(ADMIN_TOKEN)
    expect(router.state.location.pathname).toBe('/admin/orders')
  })

  it('removes cached orders when the admin signs out', async () => {
    const { user, queryClient } = setup(() => ok(makeAdminOrderPage([makeAdminOrderSummary()])))
    await screen.findByRole('table')

    await user.click(screen.getByRole('button', { name: 'Sign out' }))
    await screen.findByRole('heading', { level: 1, name: 'Admin sign in' })

    await act(async () => {})
    for (const query of queryClient.getQueryCache().findAll({ queryKey: ['admin', 'orders'] })) expect(query.state.data).toBeUndefined()
  })
})
