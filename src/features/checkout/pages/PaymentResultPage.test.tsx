import { act, screen, within } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { readCartId, writeCartId } from '@/features/cart/utils/cartIdStorage'
import { orderTokenStore } from '@/features/orders/utils/orderTokenStorage'
import { CART_ID } from '@/test/cart'
import { ORDER_NUMBER, ORDER_TOKEN, PAYMENT_ID, PAYMENT_TOKEN } from '@/test/checkout'
import { installFakeBackend, ok, problem, type Handler } from '@/test/fakeBackend'
import { countH1 } from '@/test/fixtures'
import { renderRoute } from '@/test/renderRoute'
import type { PaymentStatus } from '../types/checkout'
import { paymentTokenStore } from '../utils/paymentTokenStorage'
import { PAYMENT_POLL_TIMEOUT_MS, PaymentResultPage } from './PaymentResultPage'

const ROUTE = `GET /checkout/payments/${PAYMENT_ID}`

const status = (value: PaymentStatus) =>
  ok(
    value === 'SUCCEEDED'
      ? { status: value, orderNumber: ORDER_NUMBER, orderAccessToken: ORDER_TOKEN }
      : { status: value, orderNumber: null, orderAccessToken: null },
  )

function setup(handler: Handler, { token = PAYMENT_TOKEN }: { token?: string | null } = {}) {
  if (token) paymentTokenStore.write(PAYMENT_ID, token)
  const backend = installFakeBackend({ [ROUTE]: handler })
  const rendered = renderRoute(<PaymentResultPage />, { path: '/checkout/result/:paymentId', url: `/checkout/result/${PAYMENT_ID}` })
  return { backend, ...rendered }
}

describe('PaymentResultPage', () => {
  afterEach(() => {
    vi.useRealTimers()
    paymentTokenStore.remove(PAYMENT_ID)
    orderTokenStore.remove(ORDER_NUMBER)
  })

  it('reads the status with the stored token and polls until the payment succeeds, then opens the order', async () => {
    writeCartId(CART_ID)
    let calls = 0
    const { backend, queryClient } = setup(() => status(++calls === 1 ? 'PENDING' : 'SUCCEEDED'))
    queryClient.setQueryData(['cart', CART_ID, 'en'], { id: CART_ID })

    expect(await screen.findByRole('heading', { level: 1, name: 'Confirming your payment' })).toBeInTheDocument()
    expect(screen.getByRole('status')).toHaveTextContent('Confirming your payment')

    expect(await screen.findByTestId('location', {}, { timeout: 4000 })).toHaveTextContent(`/orders/${ORDER_NUMBER}`)
    expect(backend.requestsTo(ROUTE).map((request) => request.checkoutToken)).toEqual([PAYMENT_TOKEN, PAYMENT_TOKEN])
    expect(orderTokenStore.read(ORDER_NUMBER)).toBe(ORDER_TOKEN)
    expect(readCartId()).toBeNull()
    expect(queryClient.getQueryData(['cart', CART_ID, 'en'])).toBeUndefined()
    expect(paymentTokenStore.read(PAYMENT_ID)).toBeNull()
  })

  it.each([
    ['FAILED', 'Your payment was declined', 'Try again', '/checkout'],
    ['CANCELLED', 'Payment cancelled', 'Back to checkout', '/checkout'],
    ['EXPIRED', 'Your payment session expired', 'Back to checkout', '/checkout'],
    ['REFUNDED', 'An item sold out while you were paying', 'Go to cart', '/cart'],
  ] as const)('shows %s without success and keeps the cart', async (value, title, action, href) => {
    writeCartId(CART_ID)
    const { backend } = setup(() => status(value))

    const alert = await screen.findByRole('alert')
    expect(within(alert).getByRole('heading', { level: 1 })).toHaveTextContent(title)
    expect(within(alert).getByRole('link', { name: action })).toHaveAttribute('href', href)
    expect(screen.queryByText(/confirmed/i)).not.toBeInTheDocument()
    expect(readCartId()).toBe(CART_ID)
    expect(backend.requestsTo(ROUTE)).toHaveLength(1)
    expect(countH1()).toBe(1)
  })

  it('treats a status it does not know as still processing, never as success, and keeps the cart', async () => {
    writeCartId(CART_ID)
    setup(() => ok({ status: 'ON_HOLD', orderNumber: null, orderAccessToken: null }))

    expect(await screen.findByRole('heading', { level: 1, name: 'Your payment is still processing' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Check again' })).toBeInTheDocument()
    expect(screen.queryByText(/payment confirmed/i)).not.toBeInTheDocument()
    expect(screen.queryByTestId('location')).not.toBeInTheDocument()
    expect(readCartId()).toBe(CART_ID)
  })

  it('explains a refund and links to the cart', async () => {
    setup(() => status('REFUNDED'))

    expect(await screen.findByText('Your payment was refunded in full. Review your cart and try again.')).toBeInTheDocument()
  })

  it.each([
    ['the token is missing', { token: null }, () => status('SUCCEEDED')],
    ['the payment is unknown', {}, () => problem(404, 'PAYMENT_NOT_FOUND')],
  ] as const)('shows an error, never success, when %s', async (_label, options, handler) => {
    const { backend } = setup(handler, options)

    const alert = await screen.findByRole('alert')
    expect(within(alert).getByRole('heading', { level: 1 })).toHaveTextContent("We can't show this payment")
    expect(within(alert).getByRole('link', { name: 'Go to cart' })).toHaveAttribute('href', '/cart')
    expect(screen.queryByTestId('location')).not.toBeInTheDocument()
    if ('token' in options) expect(backend.requestsTo(ROUTE)).toHaveLength(0)
  })

  it('stops polling after a minute, says the payment is still processing and checks again on request', async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true })
    let final = false
    const { backend, user } = setup(() => status(final ? 'FAILED' : 'PENDING'))
    await screen.findByRole('heading', { name: 'Confirming your payment' })

    await act(() => vi.advanceTimersByTimeAsync(PAYMENT_POLL_TIMEOUT_MS))

    expect(await screen.findByRole('heading', { level: 1, name: 'Your payment is still processing' })).toBeInTheDocument()
    const polls = backend.requestsTo(ROUTE).length
    expect(polls).toBeGreaterThan(30)
    await act(() => vi.advanceTimersByTimeAsync(10_000))
    expect(backend.requestsTo(ROUTE)).toHaveLength(polls)

    final = true
    await user.click(screen.getByRole('button', { name: 'Check again' }))
    expect(await screen.findByRole('heading', { level: 1, name: 'Your payment was declined' })).toBeInTheDocument()
  })

  it('shows an error with retry when the status cannot be read', async () => {
    let calls = 0
    const { user } = setup(() => (++calls === 1 ? problem(500, 'HTTP_500') : status('CANCELLED')))

    const alert = await screen.findByRole('alert')
    expect(alert).toHaveTextContent("We couldn't check your payment")
    await user.click(within(alert).getByRole('button', { name: 'Try again' }))
    expect(await screen.findByRole('heading', { level: 1, name: 'Payment cancelled' })).toBeInTheDocument()
  })
})
