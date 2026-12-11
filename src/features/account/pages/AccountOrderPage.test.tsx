import { act, screen, waitFor, within } from '@testing-library/react'
import { afterEach, describe, expect, it } from 'vitest'
import { customerSessionStore } from '@/features/auth'
import { makeOrder, ORDER_NUMBER } from '@/test/checkout'
import { CUSTOMER_TOKEN, signInCustomer } from '@/test/customer'
import { installFakeBackend, ok, problem, type Handler } from '@/test/fakeBackend'
import { countH1 } from '@/test/fixtures'
import { renderRoute } from '@/test/renderRoute'
import { i18n } from '@/shared/i18n/i18n'
import { AccountOrderPage } from './AccountOrderPage'

const ROUTE = `GET /account/orders/${ORDER_NUMBER}`

function setup(handler: Handler) {
  signInCustomer()
  const backend = installFakeBackend({ [ROUTE]: handler })
  return { backend, ...renderRoute(<AccountOrderPage />, { path: '/account/orders/:orderNumber', url: `/account/orders/${ORDER_NUMBER}` }) }
}

describe('AccountOrderPage', () => {
  afterEach(() => customerSessionStore.clear())

  it('shows the order with the shared order presentation and a link back to My orders', async () => {
    const { backend } = setup(() => ok(makeOrder()))

    expect(screen.getByRole('status')).toHaveTextContent('Loading the order')
    expect(await screen.findByRole('heading', { level: 1, name: `Order ${ORDER_NUMBER}` })).toBeInTheDocument()
    const items = within(screen.getByRole('region', { name: 'Items' }))
    expect(items.getByRole('heading', { name: 'Linen Shirt' })).toBeInTheDocument()
    expect(items.getByText('Total').nextElementSibling).toHaveTextContent('₪324.80')
    expect(screen.getByRole('region', { name: 'Fulfillment' })).toHaveTextContent('Herzl 12, Apartment 3')
    expect(screen.getByRole('link', { name: 'Back to my orders' })).toHaveAttribute('href', '/account/orders')
    expect(screen.queryByText(/Thank you/)).not.toBeInTheDocument()
    expect(backend.requestsTo(ROUTE)[0]?.authorization).toBe(`Bearer ${CUSTOMER_TOKEN}`)
    expect(countH1()).toBe(1)
  })

  it('shows "order not found" with a way back for 404 (including another customer\'s order)', async () => {
    setup(() => problem(404, 'ORDER_NOT_FOUND'))

    expect(await screen.findByRole('heading', { level: 1, name: 'Order not found' })).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Back to my orders' })).toHaveAttribute('href', '/account/orders')
    expect(screen.queryByRole('region', { name: 'Items' })).not.toBeInTheDocument()
    expect(customerSessionStore.get()?.accessToken).toBe(CUSTOMER_TOKEN)
  })

  it('shows other failures with retry', async () => {
    let calls = 0
    const { user } = setup(() => (++calls === 1 ? problem(500, 'HTTP_500') : ok(makeOrder())))

    const alert = await screen.findByRole('alert')
    expect(alert).toHaveTextContent("We couldn't load this order")
    await user.click(within(alert).getByRole('button', { name: 'Try again' }))
    expect(await screen.findByRole('heading', { level: 1, name: `Order ${ORDER_NUMBER}` })).toBeInTheDocument()
  })

  it('requests the order in the current language and again in the new language after a switch', async () => {
    const { backend } = setup(({ language }) =>
      ok(makeOrder({ items: [{ ...makeOrder().items[0]!, productName: language === 'he' ? 'חולצת פשתן' : 'Linen Shirt' }] })),
    )
    expect(await screen.findByRole('heading', { name: 'Linen Shirt' })).toBeInTheDocument()
    expect(backend.languagesOf(ROUTE)).toEqual(['en'])

    await act(() => i18n.changeLanguage('he'))

    expect(await screen.findByRole('heading', { name: 'חולצת פשתן' })).toBeInTheDocument()
    expect(backend.languagesOf(ROUTE)).toEqual(['en', 'he'])
    expect(backend.requestsTo(ROUTE).every((request) => request.authorization === `Bearer ${CUSTOMER_TOKEN}`)).toBe(true)
  })

  it('ends the session when the token is rejected (401)', async () => {
    const { backend } = setup(() => problem(401, 'AUTHENTICATION_REQUIRED'))

    await waitFor(() => expect(customerSessionStore.get()).toBeNull())
    expect(customerSessionStore.wasRejected()).toBe(true)
    expect(backend.requestsTo(ROUTE)).toHaveLength(1)
    expect(screen.queryByRole('region', { name: 'Items' })).not.toBeInTheDocument()
  })
})
