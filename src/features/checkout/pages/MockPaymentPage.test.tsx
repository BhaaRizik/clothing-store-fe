import { screen, within } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { PAYMENT_ID, PROVIDER_PAYMENT_ID } from '@/test/checkout'
import { installFakeBackend, ok, problem, type Handler } from '@/test/fakeBackend'
import { countH1, deferred, ils } from '@/test/fixtures'
import { renderRoute } from '@/test/renderRoute'
import { MockPaymentPage } from './MockPaymentPage'

const PATH = `/payments/mock/${PROVIDER_PAYMENT_ID}`

const pendingPayment = () => ok({ amount: ils('324.80'), status: 'PENDING', expiresAt: '2026-12-04T10:30:00Z' })
const backToStore = () => ok({ returnUrl: `/checkout/result/${PAYMENT_ID}` })

function setup(get: Handler = pendingPayment, complete: Handler = backToStore) {
  const backend = installFakeBackend({ [`GET ${PATH}`]: get, [`POST ${PATH}/complete`]: complete })
  const rendered = renderRoute(<MockPaymentPage />, {
    path: '/checkout/mock-payment/:providerPaymentId',
    url: `/checkout/mock-payment/${PROVIDER_PAYMENT_ID}`,
  })
  return { backend, ...rendered }
}

describe('MockPaymentPage', () => {
  it('says the payment is simulated, shows the amount and offers three real choices without card fields', async () => {
    setup()

    expect(await screen.findByRole('heading', { level: 1, name: 'Simulated payment' })).toBeInTheDocument()
    expect(screen.getByText('Simulated payment — no card is needed and nothing is charged.')).toBeVisible()
    expect(screen.getByText('Amount').nextElementSibling).toHaveTextContent('₪324.80')
    expect(screen.getByRole('button', { name: 'Pay (simulate success)' })).toBeEnabled()
    expect(screen.getByRole('button', { name: 'Simulate decline' })).toBeEnabled()
    expect(screen.getByRole('button', { name: 'Cancel' })).toBeEnabled()
    expect(screen.queryByRole('textbox')).not.toBeInTheDocument()
    expect(countH1()).toBe(1)
  })

  it.each([
    ['Pay (simulate success)', 'SUCCEEDED'],
    ['Simulate decline', 'FAILED'],
    ['Cancel', 'CANCELLED'],
  ])('"%s" completes the payment as %s and returns to the store', async (button, outcome) => {
    const { user, backend } = setup()

    await user.click(await screen.findByRole('button', { name: button }))

    expect(await screen.findByTestId('location')).toHaveTextContent(`/checkout/result/${PAYMENT_ID}`)
    expect(backend.requestsTo(`POST ${PATH}/complete`).map((request) => request.body)).toEqual([{ outcome }])
  })

  it('sends one choice only', async () => {
    const reply = deferred<ReturnType<typeof backToStore>>()
    const { user, backend } = setup(pendingPayment, () => reply.promise)

    await user.click(await screen.findByRole('button', { name: 'Pay (simulate success)' }))
    expect(screen.getByRole('button', { name: 'Cancel' })).toBeDisabled()
    await user.click(screen.getByRole('button', { name: 'Cancel' }))
    expect(backend.requestsTo(`POST ${PATH}/complete`)).toHaveLength(1)
    reply.resolve(backToStore())
    expect(await screen.findByTestId('location')).toBeInTheDocument()
  })

  it('shows a not-found state for an unknown payment', async () => {
    setup(() => problem(404, 'PAYMENT_NOT_FOUND'))

    expect(await screen.findByRole('heading', { level: 1, name: 'Payment not found' })).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: /simulate/i })).not.toBeInTheDocument()
  })

  it.each([
    ['when it opens', () => problem(409, 'PAYMENT_EXPIRED'), backToStore],
    ['when a choice is sent', pendingPayment, () => problem(409, 'PAYMENT_EXPIRED')],
  ])('explains an expired payment %s and links back to checkout', async (label, get, complete) => {
    const { user } = setup(get, complete)

    if (label === 'when a choice is sent') await user.click(await screen.findByRole('button', { name: 'Pay (simulate success)' }))

    const alert = await screen.findByRole('alert')
    expect(within(alert).getByRole('heading', { level: 1 })).toHaveTextContent('This payment has expired')
    expect(within(alert).getByRole('link', { name: 'Back to checkout' })).toHaveAttribute('href', '/checkout')
  })

  it('shows a failed choice and lets the customer choose again', async () => {
    let calls = 0
    const { user } = setup(pendingPayment, () => (++calls === 1 ? problem(503, 'SERVICE_UNAVAILABLE') : backToStore()))

    await user.click(await screen.findByRole('button', { name: 'Simulate decline' }))
    expect(await screen.findByRole('alert')).toHaveTextContent("We couldn't complete this step. There's a problem on our side.")

    await user.click(screen.getByRole('button', { name: 'Simulate decline' }))
    expect(await screen.findByTestId('location')).toHaveTextContent(`/checkout/result/${PAYMENT_ID}`)
  })
})
