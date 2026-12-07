import { screen, waitFor, within } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { writeCartId } from '@/features/cart/utils/cartIdStorage'
import { CART_ID, makeCart, makeCartItem } from '@/test/cart'
import { deliveryAndPickup, makeQuote, makeQuoteItem, PAYMENT_ID, PAYMENT_TOKEN, PROVIDER_PAYMENT_ID } from '@/test/checkout'
import { installFakeBackend, ok, problem, type Handler, type Reply } from '@/test/fakeBackend'
import { countH1, deferred, ils } from '@/test/fixtures'
import { renderRoute } from '@/test/renderRoute'
import type { CheckoutOptionsResponse, FulfillmentMethod } from '../types/checkout'
import { paymentTokenStore } from '../utils/paymentTokenStorage'
import { CheckoutPage } from './CheckoutPage'

const cart = () => makeCart({ items: [makeCartItem()], itemCount: 2, subtotal: ils('299.80') })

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

const quoteFor: Handler = ({ request }) => ok(makeQuote((request.body as { fulfillmentMethod: FulfillmentMethod }).fulfillmentMethod))

type Setup = {
  options?: CheckoutOptionsResponse
  quote?: Handler
  pay?: Handler
  cartReply?: Handler
  withCart?: boolean
}

function setup({ options = deliveryAndPickup(), quote = quoteFor, pay = created, cartReply, withCart = true }: Setup = {}) {
  if (withCart) writeCartId(CART_ID)
  const backend = installFakeBackend({
    'GET /cart': cartReply ?? (() => ok(cart())),
    'GET /checkout/options': () => ok(options),
    'POST /checkout/quote': quote,
    'POST /checkout/payments': pay,
  })
  return { backend, ...renderRoute(<CheckoutPage />, { path: '/checkout' }) }
}

const summary = () => within(screen.getByRole('region', { name: 'Order summary' }))
const totalOf = () => summary().getByText('Total').nextElementSibling
const payButton = () => screen.getByRole('button', { name: 'Continue to payment' })

async function fillContact(user: ReturnType<typeof setup>['user']) {
  await user.type(await screen.findByLabelText('Full name'), 'Dana Levi')
  await user.type(screen.getByLabelText('Email'), 'dana@example.com')
  await user.type(screen.getByLabelText('Phone'), '+972 50-123-4567')
}

async function fillAddress(user: ReturnType<typeof setup>['user']) {
  await user.type(screen.getByLabelText('City'), 'Haifa')
  await user.type(screen.getByLabelText('Street'), 'Herzl')
  await user.type(screen.getByLabelText('House number'), '12')
}

describe('CheckoutPage', () => {
  it.each([
    ['there is no cart', { withCart: false }],
    ['the cart has no items', { cartReply: () => ok(makeCart()) }],
    ['the cart has expired', { cartReply: () => problem(404, 'CART_NOT_FOUND') }],
  ])('shows the empty state when %s', async (_label, options: Setup) => {
    const { backend } = setup(options)

    expect(await screen.findByRole('heading', { name: 'Your cart is empty' })).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Continue shopping' })).toHaveAttribute('href', '/categories')
    expect(screen.queryByRole('button', { name: 'Continue to payment' })).not.toBeInTheDocument()
    expect(backend.requestsTo('POST /checkout/quote')).toHaveLength(0)
    expect(countH1()).toBe(1)
  })

  it('shows the empty state when the quote finds the cart empty', async () => {
    const { user } = setup({ quote: () => problem(409, 'CART_EMPTY') })

    await user.click(await screen.findByRole('radio', { name: /Store pickup/ }))

    expect(await screen.findByRole('heading', { name: 'Your cart is empty' })).toBeInTheDocument()
  })

  it('shows loading, then an error with retry when the options fail', async () => {
    let calls = 0
    writeCartId(CART_ID)
    installFakeBackend({
      'GET /cart': () => ok(cart()),
      'GET /checkout/options': () => (++calls === 1 ? problem(500, 'HTTP_500') : ok(deliveryAndPickup())),
    })
    const { user } = renderRoute(<CheckoutPage />, { path: '/checkout' })

    expect(screen.getByRole('status')).toHaveTextContent('Loading checkout')
    const alert = await screen.findByRole('alert')
    expect(alert).toHaveTextContent("We couldn't load the delivery options")
    await user.click(within(alert).getByRole('button', { name: 'Try again' }))
    expect(await screen.findByRole('group', { name: 'Delivery or pickup' })).toBeInTheDocument()
  })

  it('lists the enabled methods with fees in a labelled group and asks to choose before quoting', async () => {
    const { backend } = setup()

    const group = await screen.findByRole('group', { name: 'Delivery or pickup' })
    expect(within(group).getByRole('radio', { name: /Delivery/ })).not.toBeChecked()
    expect(within(group).getByRole('radio', { name: /Store pickup/ })).not.toBeChecked()
    expect(group).toHaveTextContent('₪25.00')
    expect(group).toHaveTextContent('Free')
    expect(summary().getByText('Choose delivery or pickup to see your total.')).toBeInTheDocument()
    expect(backend.requestsTo('POST /checkout/quote')).toHaveLength(0)
    expect(screen.getByRole('group', { name: 'Contact details' })).toBeInTheDocument()
    expect(countH1()).toBe(1)
  })

  it('preselects the only enabled method and quotes it', async () => {
    const { backend } = setup({
      options: { ...deliveryAndPickup(), fulfillmentMethods: [{ method: 'PICKUP', fee: ils('0.00'), instructions: null }] },
    })

    expect(await screen.findByRole('radio', { name: /Store pickup/ })).toBeChecked()
    expect(screen.queryByRole('radio', { name: /Delivery/ })).not.toBeInTheDocument()
    await waitFor(() => expect(totalOf()).toHaveTextContent('₪299.80'))
    expect(backend.requestsTo('POST /checkout/quote')[0]?.body).toEqual({ fulfillmentMethod: 'PICKUP' })
    expect(backend.requestsTo('POST /checkout/quote')[0]?.cartId).toBe(CART_ID)
  })

  it('re-quotes when the fulfillment method changes; delivery shows the address, pickup its instructions', async () => {
    const { user, backend } = setup()

    await user.click(await screen.findByRole('radio', { name: /Delivery/ }))
    expect(screen.getByRole('group', { name: 'Delivery address' })).toBeInTheDocument()
    await waitFor(() => expect(totalOf()).toHaveTextContent('₪324.80'))
    expect(summary().getByText('Delivery').nextElementSibling).toHaveTextContent('₪25.00')
    expect(summary().getByText('Subtotal').nextElementSibling).toHaveTextContent('₪299.80')
    const line = summary().getByRole('heading', { name: 'Linen Shirt' }).closest('li')!
    expect(line).toHaveTextContent('Size: M · Color: Navy · Qty: 2')
    expect(line).toHaveTextContent('₪299.80')

    await user.click(screen.getByRole('radio', { name: /Store pickup/ }))
    expect(screen.queryByRole('group', { name: 'Delivery address' })).not.toBeInTheDocument()
    expect(screen.getByText('Pickup instructions:').parentElement).toHaveTextContent('Herzl 1, Haifa. Sun–Thu 10:00–19:00.')
    await waitFor(() => expect(totalOf()).toHaveTextContent('₪299.80'))
    expect(backend.requestsTo('POST /checkout/quote').map((request) => request.body)).toEqual([
      { fulfillmentMethod: 'DELIVERY' },
      { fulfillmentMethod: 'PICKUP' },
    ])
  })

  it('validates before paying: contact, method, and the address only for delivery', async () => {
    const { user, backend } = setup()

    await user.click(await screen.findByRole('button', { name: 'Continue to payment' }))
    expect(await screen.findByText('Enter your full name.')).toBeInTheDocument()
    expect(screen.getByText('Enter your email.')).toBeInTheDocument()
    expect(screen.getByText('Enter your phone number.')).toBeInTheDocument()
    expect(screen.getByText('Choose delivery or pickup.')).toBeInTheDocument()
    expect(screen.getByLabelText('Full name')).toHaveFocus()
    expect(screen.getByLabelText('Full name')).toHaveAttribute('aria-invalid', 'true')
    expect(screen.getByLabelText('Full name')).toHaveAccessibleDescription('Enter your full name.')

    await user.type(screen.getByLabelText('Full name'), 'D')
    await user.type(screen.getByLabelText('Email'), 'not-an-email')
    await user.type(screen.getByLabelText('Phone'), '12')
    await user.click(screen.getByRole('radio', { name: /Delivery/ }))
    await waitFor(() => expect(payButton()).toBeEnabled())
    await user.click(payButton())
    expect(await screen.findByText('Enter at least 2 characters.')).toBeInTheDocument()
    expect(screen.getByText('Enter a valid email address.')).toBeInTheDocument()
    expect(screen.getByText(/Enter a valid phone number/)).toBeInTheDocument()
    expect(screen.getByText('Enter the city.')).toBeInTheDocument()
    expect(screen.getByText('Enter the street.')).toBeInTheDocument()
    expect(screen.getByText('Enter the house number.')).toBeInTheDocument()
    expect(backend.requestsTo('POST /checkout/payments')).toHaveLength(0)
  })

  it('starts the payment with the quoted total, keeps its token and follows the redirect', async () => {
    const { user, backend } = setup()
    await fillContact(user)
    await user.click(screen.getByRole('radio', { name: /Delivery/ }))
    await fillAddress(user)
    await user.type(screen.getByLabelText('Postal code (optional)'), '3303112')
    await waitFor(() => expect(payButton()).toBeEnabled())

    await user.click(payButton())

    expect(await screen.findByTestId('location')).toHaveTextContent(`/checkout/mock-payment/${PROVIDER_PAYMENT_ID}`)
    const [request] = backend.requestsTo('POST /checkout/payments')
    expect(request?.cartId).toBe(CART_ID)
    expect(request?.body).toEqual({
      contact: { fullName: 'Dana Levi', email: 'dana@example.com', phone: '+972 50-123-4567' },
      fulfillmentMethod: 'DELIVERY',
      address: { city: 'Haifa', street: 'Herzl', houseNumber: '12', postalCode: '3303112' },
      expectedTotal: ils('324.80'),
    })
    expect(paymentTokenStore.read(PAYMENT_ID)).toBe(PAYMENT_TOKEN)
  })

  it('sends no address for pickup and ignores further clicks while the payment starts', async () => {
    const pending = deferred<Reply>()
    const { user, backend } = setup({ pay: () => pending.promise })
    await fillContact(user)
    await user.click(screen.getByRole('radio', { name: /Store pickup/ }))
    await waitFor(() => expect(payButton()).toBeEnabled())

    await user.click(payButton())
    const sending = await screen.findByRole('button', { name: 'Starting payment…' })
    expect(sending).toBeDisabled()
    await user.click(sending)
    expect(backend.requestsTo('POST /checkout/payments')).toHaveLength(1)
    expect(backend.requestsTo('POST /checkout/payments')[0]?.body).not.toHaveProperty('address')

    pending.resolve(created())
    expect(await screen.findByTestId('location')).toBeInTheDocument()
  })

  it('reloads the quote and asks to review it when the total changed', async () => {
    let quotes = 0
    const { user, backend } = setup({
      quote: () => ok(makeQuote('PICKUP', ++quotes > 1 ? { total: ils('319.80'), subtotal: ils('319.80') } : {})),
      pay: () => problem(409, 'CHECKOUT_TOTAL_CHANGED', { total: ils('319.80') }),
    })
    await fillContact(user)
    await user.click(screen.getByRole('radio', { name: /Store pickup/ }))
    await waitFor(() => expect(payButton()).toBeEnabled())

    await user.click(payButton())

    const alert = await screen.findByText('Prices have changed. Review the new total, then continue to payment.')
    await waitFor(() => expect(totalOf()).toHaveTextContent('₪319.80'))
    expect(alert).toHaveFocus()
    expect(screen.queryByTestId('location')).not.toBeInTheDocument()

    await waitFor(() => expect(payButton()).toBeEnabled())
    await user.click(payButton())
    await waitFor(() => expect(backend.requestsTo('POST /checkout/payments')).toHaveLength(2))
    expect(backend.requestsTo('POST /checkout/payments')[1]?.body).toMatchObject({ expectedTotal: ils('319.80') })
  })

  it('reloads the quote, blocks paying and links to the cart when items became unavailable', async () => {
    let quotes = 0
    const { user } = setup({
      quote: () =>
        ok(
          ++quotes > 1
            ? makeQuote('PICKUP', {
                canPay: false,
                items: [makeQuoteItem({ status: 'INSUFFICIENT_STOCK' }), makeQuoteItem({ variantId: 'v2', productName: 'Wool Scarf', status: 'UNAVAILABLE' })],
              })
            : makeQuote('PICKUP'),
        ),
      pay: () => problem(409, 'CHECKOUT_ITEMS_UNAVAILABLE', { items: [{ variantId: 'v2', status: 'UNAVAILABLE' }] }),
    })
    await fillContact(user)
    await user.click(screen.getByRole('radio', { name: /Store pickup/ }))
    await waitFor(() => expect(payButton()).toBeEnabled())

    await user.click(payButton())

    expect(await screen.findByText('Some items are no longer available. Review your order.')).toBeInTheDocument()
    expect(await summary().findByText('Not enough stock for this quantity.')).toBeInTheDocument()
    expect(summary().getByText('No longer available.')).toBeInTheDocument()
    expect(summary().getByText(/Update your cart to continue/)).toBeInTheDocument()
    expect(summary().getByRole('link', { name: 'Review your cart' })).toHaveAttribute('href', '/cart')
    expect(payButton()).toBeDisabled()
  })

  it('shows the price-changed notice from the quote', async () => {
    const { user } = setup({ quote: () => ok(makeQuote('PICKUP', { items: [makeQuoteItem({ priceChanged: true })] })) })

    await user.click(await screen.findByRole('radio', { name: /Store pickup/ }))

    expect(await summary().findByText(/Some prices have changed since you added the items/)).toBeInTheDocument()
  })

  it('maps server validation errors onto the fields', async () => {
    const { user } = setup({
      pay: () => {
        const reply = problem(400, 'VALIDATION_ERROR')
        return { ...reply, body: { ...(reply.body as object), errors: [{ field: 'contact.email', message: 'must be a well-formed email address' }] } }
      },
    })
    await fillContact(user)
    await user.click(screen.getByRole('radio', { name: /Store pickup/ }))
    await waitFor(() => expect(payButton()).toBeEnabled())

    await user.click(payButton())

    const email = screen.getByLabelText('Email')
    await waitFor(() => expect(email).toHaveAttribute('aria-invalid', 'true'))
    expect(email).toHaveAccessibleDescription('Check this value.')
    expect(email).toHaveFocus()
  })

  it('shows other failures with the kind of error and lets the customer retry', async () => {
    let attempts = 0
    const { user } = setup({ pay: () => (++attempts === 1 ? problem(503, 'SERVICE_UNAVAILABLE') : created()) })
    await fillContact(user)
    await user.click(screen.getByRole('radio', { name: /Store pickup/ }))
    await waitFor(() => expect(payButton()).toBeEnabled())

    await user.click(payButton())
    expect(await screen.findByText(/The payment was not started\. There's a problem on our side/)).toHaveFocus()

    await user.click(payButton())
    expect(await screen.findByTestId('location')).toHaveTextContent('/checkout/mock-payment/')
  })

  it('shows an error with retry when the quote fails', async () => {
    let quotes = 0
    const { user } = setup({ quote: () => (++quotes === 1 ? problem(500, 'HTTP_500') : ok(makeQuote('PICKUP'))) })

    await user.click(await screen.findByRole('radio', { name: /Store pickup/ }))

    const alert = await summary().findByRole('alert')
    expect(alert).toHaveTextContent("We couldn't calculate your total")
    await user.click(within(alert).getByRole('button', { name: 'Try again' }))
    await waitFor(() => expect(totalOf()).toHaveTextContent('₪299.80'))
  })
})
