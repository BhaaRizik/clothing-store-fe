import { act, screen, waitFor } from '@testing-library/react'
import { afterEach, describe, expect, it } from 'vitest'
import { customerSessionStore } from '@/features/auth'
import { writeCartId } from '@/features/cart/utils/cartIdStorage'
import { CART_ID, makeCart, makeCartItem } from '@/test/cart'
import { deliveryAndPickup, makeQuote, PAYMENT_ID, PAYMENT_TOKEN, PROVIDER_PAYMENT_ID } from '@/test/checkout'
import { CUSTOMER_TOKEN, customerProfile, inOneHour, signInCustomer } from '@/test/customer'
import { CUSTOMER_SESSION_STORAGE_KEY } from '@/features/auth/utils/customerSessionStorage'
import { installFakeBackend, ok, problem, type Handler, type Reply } from '@/test/fakeBackend'
import { ils } from '@/test/fixtures'
import { renderRoute } from '@/test/renderRoute'
import type { FulfillmentMethod } from '../types/checkout'
import { CheckoutPage } from './CheckoutPage'

const created = (): Reply => ({
  status: 201,
  body: {
    paymentId: PAYMENT_ID,
    accessToken: PAYMENT_TOKEN,
    status: 'PENDING',
    redirectUrl: `/checkout/mock-payment/${PROVIDER_PAYMENT_ID}`,
    expiresAt: '2026-12-04T10:30:00Z',
  },
})

function setup({ me = () => ok(customerProfile), pay = created }: { me?: Handler; pay?: Handler } = {}) {
  writeCartId(CART_ID)
  const backend = installFakeBackend({
    'GET /cart': () => ok(makeCart({ items: [makeCartItem()], itemCount: 2, subtotal: ils('299.80') })),
    'GET /checkout/options': () => ok(deliveryAndPickup()),
    'POST /checkout/quote': ({ request }) => ok(makeQuote((request.body as { fulfillmentMethod: FulfillmentMethod }).fulfillmentMethod)),
    'POST /checkout/payments': pay,
    'GET /account/me': me,
  })
  return { backend, ...renderRoute(<CheckoutPage />, { path: '/checkout' }) }
}

const payButton = () => screen.getByRole('button', { name: 'Continue to payment' })

async function payForPickup(user: ReturnType<typeof setup>['user']) {
  await user.click(await screen.findByRole('radio', { name: /Store pickup/ }))
  await waitFor(() => expect(payButton()).toBeEnabled())
  await user.click(payButton())
}

describe('CheckoutPage for a signed-in customer', () => {
  afterEach(() => customerSessionStore.clear())

  it('prefills the contact details from the account (still editable) and pays with the customer token', async () => {
    signInCustomer()
    const { user, backend } = setup()

    const fullName = await screen.findByLabelText('Full name')
    expect(fullName).toHaveValue('Dana Levi')
    expect(screen.getByLabelText('Email')).toHaveValue('dana@example.com')
    expect(screen.getByLabelText('Phone')).toHaveValue('+972 50-123-4567')
    expect(backend.requestsTo('GET /account/me')[0]?.authorization).toBe(`Bearer ${CUSTOMER_TOKEN}`)

    await user.clear(fullName)
    await user.type(fullName, 'Dana Cohen')
    await payForPickup(user)

    expect(await screen.findByTestId('location')).toHaveTextContent(`/checkout/mock-payment/${PROVIDER_PAYMENT_ID}`)
    const [request] = backend.requestsTo('POST /checkout/payments')
    expect(request?.authorization).toBe(`Bearer ${CUSTOMER_TOKEN}`)
    expect(request?.cartId).toBe(CART_ID)
    expect(request?.body).toMatchObject({ contact: { fullName: 'Dana Cohen', email: 'dana@example.com', phone: '+972 50-123-4567' } })
  })

  it('leaves the phone empty when the account has none', async () => {
    signInCustomer()
    setup({ me: () => ok({ ...customerProfile, phone: null }) })

    expect(await screen.findByLabelText('Full name')).toHaveValue('Dana Levi')
    expect(screen.getByLabelText('Phone')).toHaveValue('')
  })

  it('still offers the empty form when the profile cannot be loaded', async () => {
    signInCustomer()
    setup({ me: () => problem(500, 'HTTP_500') })

    expect(await screen.findByLabelText('Full name')).toHaveValue('')
    expect(customerSessionStore.get()?.accessToken).toBe(CUSTOMER_TOKEN)
  })

  it('ends the session and asks to sign in, returning to checkout, when the profile request is rejected (401)', async () => {
    signInCustomer()
    const { router } = setup({ me: () => problem(401, 'AUTHENTICATION_REQUIRED') })

    await waitFor(() => expect(router.state.location.pathname).toBe('/sign-in'))
    expect(router.state.location.search).toBe('?redirect=%2Fcheckout')
    expect(customerSessionStore.get()).toBeNull()
  })

  it('ends the session and asks to sign in when the payment request is rejected (401)', async () => {
    signInCustomer()
    const { user, router, backend } = setup({ pay: () => problem(401, 'AUTHENTICATION_REQUIRED') })
    expect(await screen.findByLabelText('Full name')).toHaveValue('Dana Levi')

    await payForPickup(user)

    await waitFor(() => expect(router.state.location.pathname).toBe('/sign-in'))
    expect(router.state.location.search).toBe('?redirect=%2Fcheckout')
    expect(customerSessionStore.get()).toBeNull()
    expect(backend.requestsTo('POST /checkout/payments')).toHaveLength(1)
  })
})

describe('CheckoutPage when another tab switches the customer', () => {
  afterEach(() => customerSessionStore.clear())

  it("prefills the new customer's details, never the previous customer's", async () => {
    signInCustomer('token-a')
    const { backend } = setup({
      me: ({ request }) =>
        ok(request.authorization === 'Bearer token-a' ? customerProfile : { fullName: 'Noa Bar', email: 'noa@example.com', phone: null }),
    })
    expect(await screen.findByLabelText('Full name')).toHaveValue('Dana Levi')

    act(() => {
      localStorage.setItem(CUSTOMER_SESSION_STORAGE_KEY, JSON.stringify({ accessToken: 'token-b', expiresAt: inOneHour() }))
      window.dispatchEvent(new StorageEvent('storage', { key: CUSTOMER_SESSION_STORAGE_KEY }))
    })

    await waitFor(() => expect(screen.getByLabelText('Full name')).toHaveValue('Noa Bar'))
    expect(screen.getByLabelText('Email')).toHaveValue('noa@example.com')
    expect(backend.requestsTo('GET /account/me').map((request) => request.authorization)).toEqual(['Bearer token-a', 'Bearer token-b'])
  })
})

describe('CheckoutPage for a guest', () => {
  it('requests no account data and pays without an Authorization header', async () => {
    const { user, backend } = setup()

    const fullName = await screen.findByLabelText('Full name')
    expect(fullName).toHaveValue('')
    await user.type(fullName, 'Dana Levi')
    await user.type(screen.getByLabelText('Email'), 'dana@example.com')
    await user.type(screen.getByLabelText('Phone'), '+972 50-123-4567')
    await payForPickup(user)

    expect(await screen.findByTestId('location')).toHaveTextContent(`/checkout/mock-payment/${PROVIDER_PAYMENT_ID}`)
    expect(backend.requestsTo('GET /account/me')).toHaveLength(0)
    expect(backend.requestsTo('POST /checkout/payments')[0]?.authorization).toBeNull()
  })
})
