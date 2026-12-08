import { act, screen, waitFor, within } from '@testing-library/react'
import { afterEach, describe, expect, it } from 'vitest'
import { adminSessionStore } from '@/features/admin'
import { i18n } from '@/shared/i18n/i18n'
import { ADMIN_TOKEN, adminProfile, signInAdmin } from '@/test/admin'
import { ADMIN_ORDER_NUMBER, ADMIN_ORDER_PATH, makeAdminOrderDetails, makeAdminOrderPage, makeAdminOrderSummary } from '@/test/adminOrders'
import { installFakeBackend, ok, problem, type Handler, type Reply } from '@/test/fakeBackend'
import { countH1 } from '@/test/fixtures'
import { renderApp } from '@/test/renderApp'

const DETAIL = `GET ${ADMIN_ORDER_PATH}`
const UPDATE = `PATCH ${ADMIN_ORDER_PATH}/fulfillment-status`
const LIST = 'GET /admin/orders'

const currentUrl = (router: ReturnType<typeof renderApp>['router']) =>
  `${router.state.location.pathname}${router.state.location.search}`

function setup(routes: { detail: Handler; update?: Handler; list?: Handler }, url = ADMIN_ORDER_PATH) {
  signInAdmin()
  const backend = installFakeBackend({
    'GET /admin/me': () => ok(adminProfile),
    [DETAIL]: routes.detail,
    [LIST]: routes.list ?? (() => ok(makeAdminOrderPage([makeAdminOrderSummary()]))),
    ...(routes.update && { [UPDATE]: routes.update }),
  })
  return { backend, ...renderApp(url) }
}

const region = (name: string) => screen.getByRole('region', { name })

describe('AdminOrderDetailsPage', () => {
  afterEach(() => adminSessionStore.clear())

  it('shows the header, items, totals, customer, delivery and payment of the order', async () => {
    const { backend } = setup({ detail: () => ok(makeAdminOrderDetails()) })

    expect(await screen.findByRole('heading', { level: 1, name: `Order ${ADMIN_ORDER_NUMBER}` })).toBeInTheDocument()
    expect(countH1()).toBe(1)
    expect(screen.getByText('Placed').nextElementSibling).not.toBeEmptyDOMElement()
    expect(screen.getByText('Last updated').nextElementSibling).not.toBeEmptyDOMElement()

    const items = within(region('Items'))
    const line = items.getByRole('heading', { level: 3, name: 'Linen Shirt' }).closest('li')!
    expect(within(line).getByRole('img', { name: 'Linen shirt in navy' })).toHaveAttribute('src', '/images/catalog/linen-shirt.svg')
    expect(within(line).getByText('SKU').nextElementSibling).toHaveTextContent('LS-NAVY-M')
    expect(within(line).getByText('Size').nextElementSibling).toHaveTextContent('M')
    expect(within(line).getByText('Color').nextElementSibling).toHaveTextContent('Navy')
    expect(within(line).getByText('Quantity').nextElementSibling).toHaveTextContent('2')
    expect(within(line).getByText('Unit price').nextElementSibling).toHaveTextContent('₪149.90')
    expect(within(line).getByText('Line total').nextElementSibling).toHaveTextContent('₪299.80')

    const totals = within(region('Totals'))
    expect(totals.getByText('Subtotal').nextElementSibling).toHaveTextContent('₪299.80')
    expect(totals.getByText('Discount').nextElementSibling).toHaveTextContent('₪0.00')
    expect(totals.getByText('Delivery fee').nextElementSibling).toHaveTextContent('₪25.00')
    expect(totals.getByText('Total').nextElementSibling).toHaveTextContent('₪324.80')

    const customer = within(region('Customer'))
    expect(customer.getByText('Name').nextElementSibling).toHaveTextContent('Dana Levi')
    expect(customer.getByText('Email').nextElementSibling).toHaveTextContent('dana@example.com')
    expect(customer.getByText('Phone').nextElementSibling).toHaveTextContent('+972 50 123 4567')

    const fulfillment = region('Fulfillment')
    expect(within(fulfillment).getByText('Method').nextElementSibling).toHaveTextContent('Delivery')
    expect(fulfillment).toHaveTextContent('Herzl 12, Apartment 3')
    expect(fulfillment).toHaveTextContent('Haifa 3303112')
    expect(fulfillment).toHaveTextContent('Notes: Ring twice')

    const payment = within(region('Payment'))
    expect(payment.getByText('Payment status').nextElementSibling).toHaveTextContent('Paid')
    expect(payment.getByText('Provider').nextElementSibling).toHaveTextContent('MOCK')
    expect(payment.getByText('Provider payment ID').nextElementSibling).toHaveTextContent('mock_pay_123')

    const [request] = backend.requestsTo(DETAIL)
    expect(request?.authorization).toBe(`Bearer ${ADMIN_TOKEN}`)
    expect(request?.acceptLanguage).toBe('en')
  })

  it('shows the pickup instructions of a pickup order', async () => {
    setup({
      detail: () => ok(makeAdminOrderDetails({ fulfillment: { method: 'PICKUP', address: null, pickupInstructions: 'Herzl 1, Haifa' } })),
    })

    const fulfillment = await screen.findByRole('region', { name: 'Fulfillment' })
    expect(within(fulfillment).getByText('Method').nextElementSibling).toHaveTextContent('Pickup')
    expect(fulfillment).toHaveTextContent('Pickup instructions')
    expect(fulfillment).toHaveTextContent('Herzl 1, Haifa')
  })

  it('requests the details again in the new language when the admin switches language', async () => {
    const { backend, user } = setup({ detail: () => ok(makeAdminOrderDetails()) })
    await screen.findByRole('heading', { level: 1 })

    await user.selectOptions(screen.getByRole('combobox', { name: 'Language' }), 'עברית')

    expect(await screen.findByRole('heading', { level: 1, name: `הזמנה ${ADMIN_ORDER_NUMBER}` })).toBeInTheDocument()
    await waitFor(() => expect(backend.languagesOf(DETAIL)).toEqual(['en', 'he']))
    expect(screen.getByRole('region', { name: 'עדכון סטטוס טיפול' })).toHaveTextContent('חדשה')
    await act(() => i18n.changeLanguage('en'))
  })

  it.each([
    ['404 ORDER_NOT_FOUND', problem(404, 'ORDER_NOT_FOUND')],
    ['400 for a malformed order number', problem(400, 'VALIDATION_ERROR')],
  ])('shows "order not found" with a way back to the list on %s', async (_label, reply: Reply) => {
    setup({ detail: () => reply })

    expect(await screen.findByRole('heading', { level: 1, name: 'Order not found' })).toBeInTheDocument()
    const links = screen.getAllByRole('link', { name: 'Back to orders' })
    for (const link of links) expect(link).toHaveAttribute('href', '/admin/orders')
  })

  it('shows an error with retry when the order cannot be loaded', async () => {
    let calls = 0
    const { user } = setup({ detail: () => (++calls === 1 ? problem(503, 'SERVICE_UNAVAILABLE') : ok(makeAdminOrderDetails())) })

    const alert = await screen.findByRole('alert')
    expect(alert).toHaveTextContent("We couldn't load this order")
    await user.click(within(alert).getByRole('button', { name: 'Try again' }))

    expect(await screen.findByRole('heading', { level: 1, name: `Order ${ADMIN_ORDER_NUMBER}` })).toBeInTheDocument()
  })

  it('opens from the list and goes back to the same filters and page', async () => {
    const { router, user } = setup(
      {
        detail: () => ok(makeAdminOrderDetails()),
        list: () => ok(makeAdminOrderPage([makeAdminOrderSummary()], { page: 1, totalItems: 25, totalPages: 2 })),
      },
      '/admin/orders?status=NEW&page=2',
    )

    await user.click(await screen.findByRole('link', { name: ADMIN_ORDER_NUMBER }))
    expect(await screen.findByRole('heading', { level: 1, name: `Order ${ADMIN_ORDER_NUMBER}` })).toBeInTheDocument()
    expect(document.activeElement).toBe(screen.getByRole('main'))

    await user.click(screen.getByRole('link', { name: 'Back to orders' }))
    await waitFor(() => expect(currentUrl(router)).toBe('/admin/orders?status=NEW&page=2'))
  })

  it('ends the session and asks to sign in again when the order answers 401', async () => {
    const { router } = setup({ detail: () => problem(401, 'AUTHENTICATION_REQUIRED') })

    expect(await screen.findByRole('heading', { level: 1, name: 'Admin sign in' })).toBeInTheDocument()
    expect(router.state.location.search).toBe(`?redirectTo=${encodeURIComponent(ADMIN_ORDER_PATH)}`)
    expect(adminSessionStore.get()).toBeNull()
  })

  it('shows an error but keeps the session when the order answers 403 ACCESS_DENIED', async () => {
    const { router } = setup({ detail: () => problem(403, 'ACCESS_DENIED') })

    const alert = await screen.findByRole('alert')
    expect(alert).toHaveTextContent("We couldn't load this order")
    expect(screen.queryByRole('region', { name: 'Update fulfillment status' })).not.toBeInTheDocument()
    expect(adminSessionStore.get()?.accessToken).toBe(ADMIN_TOKEN)
    expect(router.state.location.pathname).toBe(ADMIN_ORDER_PATH)
  })

  it('renders the order in Arabic, right to left', async () => {
    await act(() => i18n.changeLanguage('ar'))
    const { backend } = setup({ detail: () => ok(makeAdminOrderDetails()) })

    expect(await screen.findByRole('heading', { level: 1, name: `الطلب ${ADMIN_ORDER_NUMBER}` })).toBeInTheDocument()
    expect(document.documentElement).toHaveAttribute('dir', 'rtl')
    expect(document.documentElement).toHaveAttribute('lang', 'ar')
    const section = within(screen.getByRole('region', { name: 'تحديث حالة التنفيذ' }))
    expect(section.getByText('الحالة الحالية').nextElementSibling).toHaveTextContent('جديد')
    expect(within(section.getByRole('combobox', { name: 'الحالة الجديدة' })).getAllByRole('option').map((option) => option.textContent)).toEqual([
      'قيد المعالجة',
    ])
    expect(screen.getByRole('region', { name: 'الملخص' }).textContent).not.toMatch(/[٠-٩۰-۹]/)
    expect(backend.requestsTo(DETAIL)[0]?.acceptLanguage).toBe('ar')
  })

  it('is not shown, and not requested, without an admin session', async () => {
    const backend = installFakeBackend({ [DETAIL]: () => ok(makeAdminOrderDetails()) })
    renderApp(ADMIN_ORDER_PATH)

    expect(await screen.findByRole('heading', { level: 1, name: 'Admin sign in' })).toBeInTheDocument()
    expect(backend.sent).toHaveLength(0)
  })
})

describe('updating the fulfillment status', () => {
  afterEach(() => adminSessionStore.clear())

  const statusRegion = async () => screen.findByRole('region', { name: 'Update fulfillment status' })

  it('offers only the statuses the backend allows next', async () => {
    setup({ detail: () => ok(makeAdminOrderDetails({ fulfillmentStatus: 'PROCESSING', allowedNextStatuses: ['READY_FOR_PICKUP'] })) })

    const section = within(await statusRegion())
    expect(section.getByText('Current status').nextElementSibling).toHaveTextContent('Processing')
    const select = section.getByRole('combobox', { name: 'New status' })
    expect(within(select).getAllByRole('option').map((option) => option.textContent)).toEqual(['Ready for pickup'])
    expect(section.getByRole('button', { name: 'Update status' })).toBeEnabled()
  })

  it('shows a final status without any control', async () => {
    setup({ detail: () => ok(makeAdminOrderDetails({ fulfillmentStatus: 'DELIVERED', allowedNextStatuses: [] })) })

    const section = await statusRegion()
    expect(section).toHaveTextContent('Final status — no further changes.')
    expect(within(section).queryByRole('combobox')).not.toBeInTheDocument()
    expect(within(section).queryByRole('button')).not.toBeInTheDocument()
  })

  it('confirms, sends the status with the version, shows the new status and refreshes the list', async () => {
    let order = makeAdminOrderDetails({ allowedNextStatuses: ['PROCESSING'] })
    const { backend, user } = setup({
      detail: () => ok(order),
      update: ({ request }) => {
        order = makeAdminOrderDetails({
          fulfillmentStatus: 'PROCESSING',
          allowedNextStatuses: ['SHIPPED'],
          version: 4,
          updatedAt: '2026-12-08T12:00:00Z',
        })
        expect(request.body).toEqual({ status: 'PROCESSING', version: 3 })
        return ok(order)
      },
    }, '/admin/orders')
    await screen.findByRole('table')
    await user.click(screen.getByRole('link', { name: ADMIN_ORDER_NUMBER }))
    const section = within(await statusRegion())
    const listRequestsBefore = backend.requestsTo(LIST).length

    await user.click(section.getByRole('button', { name: 'Update status' }))
    const confirm = section.getByRole('group', { name: 'Confirm the status change' })
    expect(confirm).toHaveTextContent(`Change the status of order ${ADMIN_ORDER_NUMBER} from New to Processing?`)
    expect(within(confirm).getByRole('heading', { name: 'Confirm the status change' })).toHaveFocus()
    expect(section.getByRole('combobox', { name: 'New status' })).toBeDisabled()
    await user.click(within(confirm).getByRole('button', { name: 'Yes, change status' }))

    expect(await section.findByRole('status')).toHaveTextContent('Status updated to Processing.')
    expect(section.getByText('Current status').nextElementSibling).toHaveTextContent('Processing')
    expect(within(section.getByRole('combobox', { name: 'New status' })).getAllByRole('option').map((option) => option.textContent)).toEqual([
      'Shipped',
    ])
    expect(section.getByRole('heading', { level: 2, name: 'Update fulfillment status' })).toHaveFocus()
    expect(backend.requestsTo(UPDATE)).toHaveLength(1)
    expect(backend.requestsTo(UPDATE)[0]?.authorization).toBe(`Bearer ${ADMIN_TOKEN}`)

    // The list (now inactive) is marked stale and refetched when shown again.
    await user.click(screen.getByRole('link', { name: 'Back to orders' }))
    await screen.findByRole('table')
    await waitFor(() => expect(backend.requestsTo(LIST).length).toBeGreaterThan(listRequestsBefore))
  })

  it('sends nothing when the change is cancelled, and returns focus to the button', async () => {
    const { backend, user } = setup({ detail: () => ok(makeAdminOrderDetails()), update: () => ok(makeAdminOrderDetails()) })
    const section = within(await statusRegion())

    await user.click(section.getByRole('button', { name: 'Update status' }))
    await user.click(section.getByRole('button', { name: 'Cancel' }))

    expect(section.queryByRole('group')).not.toBeInTheDocument()
    expect(section.getByRole('button', { name: 'Update status' })).toHaveFocus()
    expect(backend.requestsTo(UPDATE)).toHaveLength(0)
  })

  it('disables the controls while the update is being sent', async () => {
    const { backend, user } = setup({ detail: () => ok(makeAdminOrderDetails()), update: () => ok(makeAdminOrderDetails({ fulfillmentStatus: 'PROCESSING', allowedNextStatuses: ['SHIPPED'] })) })
    const section = within(await statusRegion())
    const held = backend.hold(UPDATE)

    await user.click(section.getByRole('button', { name: 'Update status' }))
    await user.click(section.getByRole('button', { name: 'Yes, change status' }))

    expect(section.getByRole('button', { name: 'Updating…' })).toBeDisabled()
    expect(section.getByRole('button', { name: 'Cancel' })).toBeDisabled()
    expect(section.getByRole('combobox', { name: 'New status' })).toBeDisabled()
    held.release()
    expect(await section.findByText('Status updated to Processing.')).toBeInTheDocument()
  })

  it.each([
    ['ORDER_CONFLICT', 'This order was changed by someone else. The latest details have been reloaded.'],
    ['ORDER_STATUS_TRANSITION_NOT_ALLOWED', 'This status change is not allowed for the order as it is now. The latest details have been reloaded.'],
  ])('reloads the order and explains a 409 %s', async (code, message) => {
    let order = makeAdminOrderDetails()
    const { backend, user } = setup({
      detail: () => ok(order),
      update: () => {
        // Meanwhile someone else moved the order on.
        order = makeAdminOrderDetails({ fulfillmentStatus: 'PROCESSING', allowedNextStatuses: ['SHIPPED'], version: 4 })
        return problem(409, code)
      },
    })
    const section = within(await statusRegion())

    await user.click(section.getByRole('button', { name: 'Update status' }))
    await user.click(section.getByRole('button', { name: 'Yes, change status' }))

    expect(await section.findByRole('alert')).toHaveTextContent(message)
    await waitFor(() => expect(section.getByText('Current status').nextElementSibling).toHaveTextContent('Processing'))
    expect(backend.requestsTo(DETAIL)).toHaveLength(2)
    expect(within(section.getByRole('combobox', { name: 'New status' })).getAllByRole('option').map((option) => option.textContent)).toEqual([
      'Shipped',
    ])
    expect(section.queryByRole('button', { name: 'Try again' })).not.toBeInTheDocument()
  })

  it('shows other failures with a retry that sends the change again', async () => {
    let calls = 0
    const { backend, user } = setup({
      detail: () => ok(makeAdminOrderDetails()),
      update: () => (++calls === 1 ? problem(400, 'VALIDATION_ERROR') : ok(makeAdminOrderDetails({ fulfillmentStatus: 'PROCESSING', allowedNextStatuses: ['SHIPPED'], version: 4 }))),
    })
    const section = within(await statusRegion())

    await user.click(section.getByRole('button', { name: 'Update status' }))
    await user.click(section.getByRole('button', { name: 'Yes, change status' }))
    const alert = await section.findByRole('alert')
    expect(alert).toHaveTextContent("We couldn't update the status.")
    await user.click(within(alert).getByRole('button', { name: 'Try again' }))

    expect(await section.findByText('Status updated to Processing.')).toBeInTheDocument()
    expect(backend.requestsTo(UPDATE).map((request) => request.body)).toEqual([
      { status: 'PROCESSING', version: 3 },
      { status: 'PROCESSING', version: 3 },
    ])
  })

  it('defaults to the first allowed status and sends the one chosen', async () => {
    const { backend, user } = setup({
      detail: () => ok(makeAdminOrderDetails({ fulfillmentStatus: 'PROCESSING', allowedNextStatuses: ['SHIPPED', 'READY_FOR_PICKUP'] })),
      update: () => ok(makeAdminOrderDetails({ fulfillmentStatus: 'READY_FOR_PICKUP', allowedNextStatuses: ['PICKED_UP'], version: 4 })),
    })
    const section = within(await statusRegion())
    const select = section.getByRole('combobox', { name: 'New status' })

    expect(within(select).getAllByRole('option').map((option) => option.textContent)).toEqual(['Shipped', 'Ready for pickup'])
    expect(select).toHaveValue('SHIPPED')
    await user.selectOptions(select, 'Ready for pickup')
    await user.click(section.getByRole('button', { name: 'Update status' }))
    expect(section.getByRole('group')).toHaveTextContent('from Processing to Ready for pickup?')
    await user.click(section.getByRole('button', { name: 'Yes, change status' }))

    expect(await section.findByText('Status updated to Ready for pickup.')).toBeInTheDocument()
    expect(backend.requestsTo(UPDATE).map((request) => request.body)).toEqual([{ status: 'READY_FOR_PICKUP', version: 3 }])
  })

  it.each([
    [403, 'ACCESS_DENIED'],
    [404, 'ORDER_NOT_FOUND'],
  ])('shows a %i %s on the update as a failure with retry, keeping the session and the shown order', async (status, code) => {
    const { backend, user } = setup({ detail: () => ok(makeAdminOrderDetails()), update: () => problem(status, code) })
    const section = within(await statusRegion())

    await user.click(section.getByRole('button', { name: 'Update status' }))
    await user.click(section.getByRole('button', { name: 'Yes, change status' }))

    const alert = await section.findByRole('alert')
    expect(alert).toHaveTextContent("We couldn't update the status.")
    expect(within(alert).getByRole('button', { name: 'Try again' })).toBeInTheDocument()
    expect(section.getByText('Current status').nextElementSibling).toHaveTextContent('New')
    expect(adminSessionStore.get()?.accessToken).toBe(ADMIN_TOKEN)
    // Not a stale-order answer: the order is not reloaded.
    expect(backend.requestsTo(DETAIL)).toHaveLength(1)
  })

  it('ends the session, removes cached order data and asks to sign in again when the update answers 401', async () => {
    const { router, user, queryClient } = setup(
      { detail: () => ok(makeAdminOrderDetails()), update: () => problem(401, 'AUTHENTICATION_REQUIRED') },
      '/admin/orders',
    )
    await screen.findByRole('table')
    await user.click(screen.getByRole('link', { name: ADMIN_ORDER_NUMBER }))
    const section = within(await statusRegion())
    const cachedOrders = () => queryClient.getQueryCache().findAll({ queryKey: ['admin', 'orders'] })
    expect(cachedOrders().filter((query) => query.state.data !== undefined)).toHaveLength(2)

    await user.click(section.getByRole('button', { name: 'Update status' }))
    await user.click(section.getByRole('button', { name: 'Yes, change status' }))

    expect(await screen.findByRole('heading', { level: 1, name: 'Admin sign in' })).toBeInTheDocument()
    expect(router.state.location.pathname).toBe('/admin/login')
    expect(adminSessionStore.get()).toBeNull()
    // No customer data (list, details) or admin profile is left in memory after the session ended.
    for (const query of queryClient.getQueryCache().findAll({ queryKey: ['admin'] })) expect(query.state.data).toBeUndefined()
    expect(cachedOrders()).toHaveLength(0)
  })
})
