import { screen, within } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { makeOrder, ORDER_NUMBER, ORDER_TOKEN } from '@/test/checkout'
import { installFakeBackend, ok, problem, type Handler } from '@/test/fakeBackend'
import { countH1 } from '@/test/fixtures'
import { renderRoute } from '@/test/renderRoute'
import { rememberOrderAccess } from '../utils/orderTokenStorage'
import { OrderConfirmationPage } from './OrderConfirmationPage'

const ROUTE = `GET /orders/${ORDER_NUMBER}`

function setup(handler: Handler, { token = ORDER_TOKEN }: { token?: string | null } = {}) {
  if (token) rememberOrderAccess(ORDER_NUMBER, token)
  const backend = installFakeBackend({ [ROUTE]: handler })
  const rendered = renderRoute(<OrderConfirmationPage />, { path: '/orders/:orderNumber', url: `/orders/${ORDER_NUMBER}` })
  return { backend, ...rendered }
}

describe('OrderConfirmationPage', () => {
  it('thanks the customer and shows the order number, items, totals, delivery and contact', async () => {
    const { backend } = setup(() => ok(makeOrder()))

    expect(await screen.findByRole('heading', { level: 1, name: 'Thank you, your order is confirmed' })).toBeInTheDocument()
    expect(screen.getByText(ORDER_NUMBER)).toBeVisible()
    expect(screen.getByText('Name').nextElementSibling).toHaveTextContent('Dana Levi')

    const items = within(screen.getByRole('region', { name: 'Items' }))
    expect(items.getByRole('heading', { name: 'Linen Shirt' }).closest('li')).toHaveTextContent('Size: M · Color: Navy · Qty: 2₪299.80')
    expect(items.getByText('Subtotal').nextElementSibling).toHaveTextContent('₪299.80')
    expect(items.getByText('Delivery').nextElementSibling).toHaveTextContent('₪25.00')
    expect(items.getByText('Total').nextElementSibling).toHaveTextContent('₪324.80')

    const fulfillment = screen.getByRole('region', { name: 'Fulfillment' })
    expect(fulfillment).toHaveTextContent('Delivery to')
    expect(fulfillment).toHaveTextContent('Herzl 12, Apartment 3')
    expect(fulfillment).toHaveTextContent('Haifa')
    expect(backend.requestsTo(ROUTE)[0]?.orderToken).toBe(ORDER_TOKEN)
    expect(countH1()).toBe(1)
  })

  it('shows pickup instructions for a pickup order', async () => {
    setup(() =>
      ok(makeOrder({ fulfillment: { method: 'PICKUP', address: null, pickupInstructions: 'Herzl 1, Haifa' }, deliveryFee: { amount: '0.00', currency: 'ILS' } })),
    )

    const fulfillment = await screen.findByRole('region', { name: 'Fulfillment' })
    expect(fulfillment).toHaveTextContent('Store pickup')
    expect(fulfillment).toHaveTextContent('Herzl 1, Haifa')
  })

  it.each([
    ['there is no token in this tab', { token: null }, () => ok(makeOrder())],
    ['the order is not found', {}, () => problem(404, 'ORDER_NOT_FOUND')],
  ] as const)('shows not found, never a confirmation, when %s', async (_label, options, handler) => {
    const { backend } = setup(handler, options)

    expect(await screen.findByRole('heading', { level: 1, name: 'Order not found' })).toBeInTheDocument()
    expect(screen.queryByText(/Thank you/)).not.toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Continue shopping' })).toHaveAttribute('href', '/categories')
    if ('token' in options) expect(backend.requestsTo(ROUTE)).toHaveLength(0)
  })

  it('shows an error with retry when the order cannot be loaded', async () => {
    let calls = 0
    const { user } = setup(() => (++calls === 1 ? problem(500, 'HTTP_500') : ok(makeOrder())))

    const alert = await screen.findByRole('alert')
    expect(alert).toHaveTextContent("We couldn't load your order")
    await user.click(within(alert).getByRole('button', { name: 'Try again' }))
    expect(await screen.findByRole('heading', { level: 1, name: 'Thank you, your order is confirmed' })).toBeInTheDocument()
  })
})
