import { screen, waitFor, within } from '@testing-library/react'
import { afterEach, describe, expect, it } from 'vitest'
import { tooManyAttempts } from '@/test/admin'
import { accountOrderPage, CUSTOMER_EMAIL, CUSTOMER_PASSWORD, customerTokenReply } from '@/test/customer'
import { deferred } from '@/test/fixtures'
import { installFakeBackend, ok, problem, type Handler, type Reply } from '@/test/fakeBackend'
import { renderApp } from '@/test/renderApp'
import { customerSessionStore } from '../hooks/customerSessionStore'

const ROUTE = 'POST /auth/customer/login'

function setup(login: Handler, url = '/sign-in') {
  const backend = installFakeBackend({
    [ROUTE]: login,
    'GET /cart': () => problem(404, 'CART_NOT_FOUND'),
    'GET /categories': () => ok([]),
    'GET /account/orders': () => accountOrderPage([]),
  })
  return { backend, ...renderApp(url) }
}

async function signIn(user: ReturnType<typeof renderApp>['user'], email = CUSTOMER_EMAIL, password = CUSTOMER_PASSWORD) {
  const emailField = await screen.findByLabelText('Email')
  if (email) await user.type(emailField, email)
  if (password) await user.type(screen.getByLabelText('Password'), password)
  await user.click(within(screen.getByRole('main')).getByRole('button', { name: 'Sign in' }))
}

describe('SignInPage', () => {
  afterEach(() => customerSessionStore.clear())

  it('has labelled fields, an empty alert region and a link to register that keeps the redirect', async () => {
    setup(() => customerTokenReply(), '/sign-in?redirect=%2Fcheckout')

    expect(await screen.findByRole('heading', { level: 1, name: 'Sign in' })).toBeInTheDocument()
    expect(screen.getByLabelText('Password')).toHaveAttribute('autocomplete', 'current-password')
    expect(screen.getByRole('alert')).toBeEmptyDOMElement()
    expect(within(screen.getByRole('main')).getByRole('link', { name: 'Create an account' })).toHaveAttribute(
      'href',
      '/register?redirect=%2Fcheckout',
    )
  })

  it('validates required fields before sending', async () => {
    const { user, backend } = setup(() => customerTokenReply())
    await signIn(user, '', '')

    expect(await screen.findByText('Enter your email.')).toBeInTheDocument()
    expect(screen.getByText('Enter your password.')).toBeInTheDocument()
    expect(screen.getByLabelText('Email')).toHaveFocus()
    expect(backend.requestsTo(ROUTE)).toHaveLength(0)
  })

  it('signs in, disabling the button while sending, and continues to My orders', async () => {
    const pending = deferred<Reply>()
    const { user, backend, router } = setup(() => pending.promise)
    await signIn(user)

    expect(await screen.findByRole('button', { name: 'Signing in…' })).toBeDisabled()
    pending.resolve(customerTokenReply(200, 'signed-in-token'))

    expect(await screen.findByRole('heading', { level: 1, name: 'My orders' })).toBeInTheDocument()
    expect(router.state.location.pathname).toBe('/account/orders')
    expect(backend.requestsTo(ROUTE)[0]?.body).toEqual({ email: CUSTOMER_EMAIL, password: CUSTOMER_PASSWORD })
    expect(customerSessionStore.get()?.accessToken).toBe('signed-in-token')
  })

  it('returns to a safe redirect target', async () => {
    const { user, router } = setup(() => customerTokenReply(), '/sign-in?redirect=%2Fcategories')
    await signIn(user)
    await waitFor(() => expect(router.state.location.pathname).toBe('/categories'))
  })

  it('ignores an external redirect target', async () => {
    const { user, router } = setup(() => customerTokenReply(), '/sign-in?redirect=%2F%2Fevil.com')
    await signIn(user)
    await waitFor(() => expect(router.state.location.pathname).toBe('/account/orders'))
  })

  it('says the credentials are wrong without saying which, and stays signed out (401)', async () => {
    const { user } = setup(() => problem(401, 'INVALID_CREDENTIALS'))
    await signIn(user)

    expect(await screen.findByRole('alert')).toHaveTextContent('Email or password is incorrect.')
    expect(screen.getByRole('button', { name: 'Sign in' })).toHaveFocus()
    expect(customerSessionStore.get()).toBeNull()
  })

  it('shows a 400 VALIDATION_ERROR from the backend on the rejected fields', async () => {
    const { user } = setup(() => {
      const reply = problem(400, 'VALIDATION_ERROR')
      return { ...reply, body: { ...(reply.body as object), errors: [{ field: 'email', message: 'must be a well-formed email address' }] } }
    })
    await signIn(user)

    const email = screen.getByLabelText('Email')
    await waitFor(() => expect(email).toHaveAttribute('aria-invalid', 'true'))
    expect(email).toHaveAccessibleDescription('Check this value and try again.')
    expect(email).toHaveFocus()
    expect(screen.getByLabelText('Password')).not.toHaveAttribute('aria-invalid')
    expect(customerSessionStore.get()).toBeNull()
  })

  it('creates no session and shows an error when the token response is malformed', async () => {
    const { user, router } = setup(() => ok({ accessToken: 'tok', tokenType: 'Basic', expiresAt: '2099-01-01T00:00:00Z' }))
    await signIn(user)

    expect(await screen.findByRole('alert')).toHaveTextContent('Something unexpected happened. Please try again.')
    expect(customerSessionStore.get()).toBeNull()
    expect(localStorage.getItem('clothing-store.customerSession')).toBeNull()
    expect(router.state.location.pathname).toBe('/sign-in')
  })

  it.each([
    [61, 'Too many sign-in attempts. Try again in 2 minutes.'],
    [30, 'Too many sign-in attempts. Try again in 1 minute.'],
  ])('reports the wait after too many attempts (429, %i s)', async (seconds, text) => {
    const { user } = setup(() => tooManyAttempts(seconds))
    await signIn(user)
    expect(await screen.findByRole('alert')).toHaveTextContent(text)
  })
})
