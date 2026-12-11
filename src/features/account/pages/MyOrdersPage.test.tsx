import { screen, waitFor, within } from '@testing-library/react'
import { afterEach, describe, expect, it } from 'vitest'
import { customerSessionStore } from '@/features/auth'
import { accountOrderPage, CUSTOMER_TOKEN, makeAccountOrder, signInCustomer } from '@/test/customer'
import { installFakeBackend, problem, type Handler, type Reply } from '@/test/fakeBackend'
import { countH1, deferred } from '@/test/fixtures'
import { renderRoute } from '@/test/renderRoute'
import { MyOrdersPage } from './MyOrdersPage'

const ROUTE = 'GET /account/orders'

function setup(handler: Handler, url = '/account/orders') {
  signInCustomer()
  const backend = installFakeBackend({ [ROUTE]: handler })
  return { backend, ...renderRoute(<MyOrdersPage />, { path: '/account/orders', url }) }
}

const orderList = () => within(screen.getByRole('list', { name: 'Your orders, newest first' }))

describe('MyOrdersPage', () => {
  afterEach(() => customerSessionStore.clear())

  it('shows loading, then the orders with number, date, total, item count and statuses, each linking to its details', async () => {
    const pending = deferred<Reply>()
    const { backend } = setup(() => pending.promise)
    expect(screen.getByRole('status')).toHaveTextContent('Loading your orders')

    pending.resolve(
      accountOrderPage([
        makeAccountOrder(),
        makeAccountOrder({ orderNumber: 'CS-20261101-XYZ999', fulfillmentStatus: 'NEW', itemCount: 1, total: { amount: '99.90', currency: 'ILS' } }),
      ]),
    )

    const link = await screen.findByRole('link', { name: 'Order CS-20261204-ABC123' })
    expect(link).toHaveAttribute('href', '/account/orders/CS-20261204-ABC123')
    const first = link.closest('li')!
    expect(first).toHaveTextContent('Payment: Paid')
    expect(first).toHaveTextContent('Status: Shipped')
    expect(within(first).getByText('Date').nextElementSibling).toHaveTextContent('4 Dec 2026')
    expect(within(first).getByText('Items').nextElementSibling).toHaveTextContent('2')
    expect(within(first).getByText('Total').nextElementSibling).toHaveTextContent('₪324.80')
    const second = screen.getByRole('link', { name: 'Order CS-20261101-XYZ999' }).closest('li')!
    expect(second).toHaveTextContent('Status: Received')
    expect(orderList().getAllByRole('listitem')).toHaveLength(2)

    const [request] = backend.requestsTo(ROUTE)
    expect(request?.params).toEqual({ page: 0, size: 20 })
    expect(request?.authorization).toBe(`Bearer ${CUSTOMER_TOKEN}`)
    expect(screen.queryByRole('navigation', { name: 'Pages' })).not.toBeInTheDocument()
    expect(countH1()).toBe(1)
  })

  it('shows an unknown status as sent', async () => {
    setup(() => accountOrderPage([makeAccountOrder({ paymentStatus: 'REFUNDED', fulfillmentStatus: 'RETURNED' })]))
    const card = (await screen.findByRole('link', { name: /Order/ })).closest('li')!
    expect(card).toHaveTextContent('Payment: REFUNDED')
    expect(card).toHaveTextContent('Status: RETURNED')
  })

  it('shows the empty state with a way to start shopping', async () => {
    setup(() => accountOrderPage([]))

    expect(await screen.findByRole('heading', { name: 'No orders yet' })).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Browse categories' })).toHaveAttribute('href', '/categories')
    expect(screen.getByRole('link', { name: 'Go to home' })).toHaveAttribute('href', '/')
  })

  it('shows an error with retry', async () => {
    let calls = 0
    const { user } = setup(() => (++calls === 1 ? problem(500, 'HTTP_500') : accountOrderPage([makeAccountOrder()])))

    const alert = await screen.findByRole('alert')
    expect(alert).toHaveTextContent("We couldn't load your orders")
    await user.click(within(alert).getByRole('button', { name: 'Try again' }))
    expect(await screen.findByRole('link', { name: 'Order CS-20261204-ABC123' })).toBeInTheDocument()
  })

  it('pages through the orders with the page number in the URL', async () => {
    const { backend, user, router } = setup(({ request }) => {
      const page = Number(request.params?.page)
      return accountOrderPage([makeAccountOrder({ orderNumber: `CS-PAGE-${page}` })], { page, totalItems: 45, totalPages: 3 })
    }, '/account/orders?page=2')

    const pages = await screen.findByRole('navigation', { name: 'Pages' })
    expect(await screen.findByRole('link', { name: 'Order CS-PAGE-1' })).toBeInTheDocument()
    expect(pages).toHaveTextContent('Page 2 of 3')
    expect(within(pages).getByRole('link', { name: 'Previous page' })).toHaveAttribute('href', '/account/orders')
    expect(backend.requestsTo(ROUTE)[0]?.params).toEqual({ page: 1, size: 20 })

    await user.click(within(pages).getByRole('link', { name: 'Next page' }))

    expect(await screen.findByRole('link', { name: 'Order CS-PAGE-2' })).toBeInTheDocument()
    expect(router.state.location.search).toBe('?page=3')
    expect(screen.getByRole('navigation', { name: 'Pages' })).toHaveTextContent('Page 3 of 3')
    expect(within(screen.getByRole('navigation', { name: 'Pages' })).queryByRole('link', { name: 'Next page' })).not.toBeInTheDocument()
  })

  it('offers the first page when the requested page is past the end', async () => {
    setup(() => accountOrderPage([], { page: 8, totalItems: 3, totalPages: 1 }), '/account/orders?page=9')
    expect(await screen.findByRole('heading', { name: 'This page has no orders' })).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Go to the first page' })).toHaveAttribute('href', '/account/orders')
  })

  it.each(['abc', '-1', '0', '2.5'])('falls back to the first page for ?page=%s', async (value) => {
    const { backend } = setup(() => accountOrderPage([makeAccountOrder()]), `/account/orders?page=${value}`)
    expect(await screen.findByRole('link', { name: 'Order CS-20261204-ABC123' })).toBeInTheDocument()
    expect(backend.requestsTo(ROUTE)[0]?.params).toEqual({ page: 0, size: 20 })
  })

  it('ends the session when the token is rejected (401)', async () => {
    const { backend } = setup(() => problem(401, 'AUTHENTICATION_REQUIRED'))
    await waitFor(() => expect(customerSessionStore.get()).toBeNull())
    expect(customerSessionStore.wasRejected()).toBe(true)
    expect(backend.requestsTo(ROUTE)).toHaveLength(1)
  })
})
