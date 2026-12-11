import { screen, waitFor, within } from '@testing-library/react'
import { afterEach, describe, expect, it } from 'vitest'
import { accountOrderPage, CUSTOMER_EMAIL, CUSTOMER_PASSWORD, customerTokenReply } from '@/test/customer'
import { installFakeBackend, problem, type Handler, type Reply } from '@/test/fakeBackend'
import { countH1 } from '@/test/fixtures'
import { renderApp } from '@/test/renderApp'
import { customerSessionStore } from '../hooks/customerSessionStore'

const ROUTE = 'POST /auth/customer/register'

function setup(registerReply: Handler, url = '/register') {
  const backend = installFakeBackend({
    [ROUTE]: registerReply,
    'GET /cart': () => problem(404, 'CART_NOT_FOUND'),
    'GET /account/orders': () => accountOrderPage([]),
  })
  return { backend, ...renderApp(url) }
}

type User = ReturnType<typeof renderApp>['user']

async function fill(user: User, { fullName = 'Dana Levi', email = CUSTOMER_EMAIL, password = CUSTOMER_PASSWORD, phone = '' } = {}) {
  if (fullName) await user.type(await screen.findByLabelText('Full name'), fullName)
  if (email) await user.type(screen.getByLabelText('Email'), email)
  if (password) await user.type(screen.getByLabelText('Password'), password)
  if (phone) await user.type(screen.getByLabelText('Phone (optional)'), phone)
}

const submit = (user: User) => user.click(screen.getByRole('button', { name: 'Create account' }))

const validationError = (fields: { field: string; message: string }[]): Reply => {
  const reply = problem(400, 'VALIDATION_ERROR')
  return { ...reply, body: { ...(reply.body as object), errors: fields } }
}

describe('RegisterPage', () => {
  afterEach(() => customerSessionStore.clear())

  it('renders labelled fields with registration autocomplete and links to sign in', async () => {
    setup(() => customerTokenReply(201))

    expect(await screen.findByRole('heading', { level: 1, name: 'Create an account' })).toBeInTheDocument()
    expect(screen.getByLabelText('Full name')).toHaveAttribute('autocomplete', 'name')
    expect(screen.getByLabelText('Email')).toHaveAttribute('type', 'email')
    const password = screen.getByLabelText('Password')
    expect(password).toHaveAttribute('autocomplete', 'new-password')
    expect(password).toHaveAccessibleDescription('8 to 128 characters.')
    expect(screen.getByLabelText('Phone (optional)')).toHaveAttribute('type', 'tel')
    const main = within(screen.getByRole('main'))
    expect(main.getByRole('link', { name: 'Sign in' })).toHaveAttribute('href', '/sign-in')
    expect(countH1()).toBe(1)
  })

  it('validates before sending: required fields and password length, focusing the first invalid field', async () => {
    const { user, backend } = setup(() => customerTokenReply(201))
    await screen.findByLabelText('Full name')
    await submit(user)

    expect(await screen.findByText('Enter your full name.')).toBeInTheDocument()
    expect(screen.getByText('Enter your email.')).toBeInTheDocument()
    expect(screen.getByText('Enter your password.')).toBeInTheDocument()
    expect(screen.getByLabelText('Full name')).toHaveFocus()
    expect(screen.getByLabelText('Full name')).toHaveAttribute('aria-invalid', 'true')

    await fill(user, { password: 'short12' })
    await submit(user)
    expect(await screen.findByText('Password must be at least 8 characters.')).toBeInTheDocument()
    expect(screen.getByLabelText('Password')).toHaveAccessibleDescription('8 to 128 characters. Password must be at least 8 characters.')
    expect(backend.requestsTo(ROUTE)).toHaveLength(0)
  })

  it('rejects a password longer than 128 characters', async () => {
    const { user, backend } = setup(() => customerTokenReply(201))
    await fill(user, { password: 'x'.repeat(129) })
    await submit(user)
    expect(await screen.findByText('Password must be at most 128 characters.')).toBeInTheDocument()
    expect(backend.requestsTo(ROUTE)).toHaveLength(0)
  })

  it('validates the full name length and the phone format like the backend', async () => {
    const { user, backend } = setup(() => customerTokenReply(201))
    await fill(user, { fullName: ' A ', phone: '12-34' })
    await submit(user)

    expect(await screen.findByText('Full name must be at least 2 characters.')).toBeInTheDocument()
    expect(screen.getByLabelText('Phone (optional)')).toHaveAccessibleDescription(
      'Enter a valid phone number, for example +972 50-123-4567.',
    )
    expect(screen.getByLabelText('Full name')).toHaveFocus()

    await user.type(screen.getByLabelText('Full name'), 'x'.repeat(100))
    await submit(user)
    expect(await screen.findByText('Full name must be at most 100 characters.')).toBeInTheDocument()
    expect(backend.requestsTo(ROUTE)).toHaveLength(0)
  })

  it('accepts a 128-character password', async () => {
    const password = 'p'.repeat(128)
    const { user, backend } = setup(() => customerTokenReply(201))
    await fill(user, { password })
    await submit(user)

    expect(await screen.findByRole('heading', { level: 1, name: 'My orders' })).toBeInTheDocument()
    expect(backend.requestsTo(ROUTE)[0]?.body).toMatchObject({ password })
  })

  it('ignores an external ?redirect= and continues to My orders', async () => {
    const { user, router } = setup(() => customerTokenReply(201), '/register?redirect=https%3A%2F%2Fevil.example%2Fsteal')
    await fill(user)
    await submit(user)

    expect(await screen.findByRole('heading', { level: 1, name: 'My orders' })).toBeInTheDocument()
    expect(router.state.location.pathname).toBe('/account/orders')
    expect(router.state.location.search).toBe('')
  })

  it('registers, signs the customer in automatically and opens My orders (phone left out when blank)', async () => {
    const { user, backend, router } = setup(() => customerTokenReply(201, 'new-customer-token'))
    await fill(user)
    await submit(user)

    expect(await screen.findByRole('heading', { level: 1, name: 'My orders' })).toBeInTheDocument()
    expect(router.state.location.pathname).toBe('/account/orders')
    expect(backend.requestsTo(ROUTE)[0]?.body).toEqual({ fullName: 'Dana Levi', email: CUSTOMER_EMAIL, password: CUSTOMER_PASSWORD })
    expect(customerSessionStore.get()?.accessToken).toBe('new-customer-token')
    expect(backend.requestsTo('GET /account/orders')[0]?.authorization).toBe('Bearer new-customer-token')
  })

  it('sends the phone when given and continues to a safe redirect target', async () => {
    const { user, backend, router } = setup(() => customerTokenReply(201), '/register?redirect=%2Faccount%2Forders%3Fpage%3D1')
    await fill(user, { phone: '+972 50-123-4567' })
    await submit(user)

    await waitFor(() => expect(router.state.location.search).toBe('?page=1'))
    expect(backend.requestsTo(ROUTE)[0]?.body).toMatchObject({ phone: '+972 50-123-4567' })
  })

  it('shows a duplicate email on the email field with a link to sign in', async () => {
    const { user } = setup(() => problem(409, 'EMAIL_ALREADY_REGISTERED'), '/register?redirect=%2Fcheckout')
    await fill(user)
    await submit(user)

    const email = screen.getByLabelText('Email')
    await waitFor(() => expect(email).toHaveAttribute('aria-invalid', 'true'))
    expect(email).toHaveAccessibleDescription('An account with this email already exists. Sign in instead')
    expect(email).toHaveFocus()
    expect(screen.getByRole('link', { name: 'Sign in instead' })).toHaveAttribute('href', '/sign-in?redirect=%2Fcheckout')
    expect(customerSessionStore.get()).toBeNull()
  })

  it('maps the backend validation errors onto the fields', async () => {
    const { user } = setup(() =>
      validationError([
        { field: 'phone', message: 'must be a valid phone number' },
        { field: 'fullName', message: 'size must be between 1 and 100' },
      ]),
    )
    await fill(user, { phone: '050-1234567' })
    await submit(user)

    const phone = screen.getByLabelText('Phone (optional)')
    await waitFor(() => expect(phone).toHaveAttribute('aria-invalid', 'true'))
    expect(phone).toHaveAccessibleDescription('Check this value and try again.')
    expect(screen.getByLabelText('Full name')).toHaveAttribute('aria-invalid', 'true')
    expect(screen.getByLabelText('Email')).not.toHaveAttribute('aria-invalid')
  })

  it('announces other failures in the alert region and keeps the customer signed out', async () => {
    const { user } = setup(() => problem(500, 'HTTP_500'))
    await fill(user)
    await submit(user)

    expect(await screen.findByRole('alert')).toHaveTextContent("There's a problem on our side. Please try again later.")
    expect(screen.getByRole('button', { name: 'Create account' })).toBeEnabled()
    expect(customerSessionStore.get()).toBeNull()
  })
})
