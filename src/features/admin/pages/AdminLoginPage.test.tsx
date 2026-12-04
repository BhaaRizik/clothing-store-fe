import { screen, waitFor } from '@testing-library/react'
import { AxiosError } from 'axios'
import { afterEach, describe, expect, it } from 'vitest'
import { adminSessionStore } from '@/features/admin'
import { ADMIN_EMAIL, adminProfile, inOneHour, tooManyAttempts } from '@/test/admin'
import { installFakeBackend, ok, problem, type Handler } from '@/test/fakeBackend'
import { renderApp } from '@/test/renderApp'

const PASSWORD = 'correct horse battery staple'
const TOKEN = 'issued-token'

const tokenReply = () => ok({ accessToken: TOKEN, tokenType: 'Bearer', expiresAt: inOneHour() })

function setup(login: Handler, url = '/admin/login') {
  const backend = installFakeBackend({ 'POST /auth/admin/login': login, 'GET /admin/me': () => ok(adminProfile) })
  const rendered = renderApp(url)
  return { backend, ...rendered }
}

async function fillAndSubmit(user: ReturnType<typeof renderApp>['user'], email = ADMIN_EMAIL, password = PASSWORD) {
  if (email) await user.type(await screen.findByLabelText('Email'), email)
  if (password) await user.type(screen.getByLabelText('Password'), password)
  await user.click(screen.getByRole('button', { name: 'Sign in' }))
}

describe('AdminLoginPage', () => {
  afterEach(() => adminSessionStore.clear())

  it('renders labelled email and password fields with sign-in autocomplete', async () => {
    setup(tokenReply)

    expect(await screen.findByRole('heading', { level: 1, name: 'Admin sign in' })).toBeInTheDocument()
    const email = screen.getByLabelText('Email')
    expect(email).toHaveAttribute('type', 'email')
    expect(email).toHaveAttribute('autocomplete', 'username')
    const password = screen.getByLabelText('Password')
    expect(password).toHaveAttribute('type', 'password')
    expect(password).toHaveAttribute('autocomplete', 'current-password')
  })

  it('validates before sending: required fields, focus on the first invalid field', async () => {
    const { user, backend } = setup(tokenReply)
    await user.click(await screen.findByRole('button', { name: 'Sign in' }))

    const email = screen.getByLabelText('Email')
    expect(await screen.findByText('Enter your email.')).toBeInTheDocument()
    expect(screen.getByText('Enter your password.')).toBeInTheDocument()
    expect(email).toHaveAttribute('aria-invalid', 'true')
    expect(email).toHaveAccessibleDescription('Enter your email.')
    expect(screen.getByLabelText('Password')).toHaveAccessibleDescription('Enter your password.')
    expect(email).toHaveFocus()
    expect(backend.requestsTo('POST /auth/admin/login')).toHaveLength(0)
  })

  it('rejects a malformed email and over-long values', async () => {
    const { user, backend } = setup(tokenReply)
    await fillAndSubmit(user, 'not-an-email', 'x')
    expect(await screen.findByText('Enter a valid email address.')).toBeInTheDocument()

    const email = screen.getByLabelText('Email')
    await user.clear(email)
    await user.type(email, `${'a'.repeat(250)}@b.co`)
    const password = screen.getByLabelText('Password')
    await user.clear(password)
    await user.click(password)
    await user.paste('p'.repeat(129))
    await user.click(screen.getByRole('button', { name: 'Sign in' }))

    expect(await screen.findByText('Email must be at most 254 characters.')).toBeInTheDocument()
    expect(screen.getByText('Password must be at most 128 characters.')).toBeInTheDocument()
    expect(backend.requestsTo('POST /auth/admin/login')).toHaveLength(0)
  })

  it('signs in, stores the session and continues to redirectTo', async () => {
    const { user, router, backend } = setup(tokenReply, '/admin/login?redirectTo=%2Fadmin%2Forders%3Fpage%3D2')
    await fillAndSubmit(user, `  ${ADMIN_EMAIL} `)

    await waitFor(() => expect(router.state.location.pathname).toBe('/admin/orders'))
    expect(router.state.location.search).toBe('?page=2')
    expect(adminSessionStore.get()?.accessToken).toBe(TOKEN)
    const [login] = backend.requestsTo('POST /auth/admin/login')
    expect(login?.body).toEqual({ email: ADMIN_EMAIL, password: PASSWORD })
    expect(login?.authorization).toBeNull()
    await waitFor(() => expect(backend.requestsTo('GET /admin/me')[0]?.authorization).toBe(`Bearer ${TOKEN}`))
  })

  it('goes to the admin home without redirectTo', async () => {
    const { user, router } = setup(tokenReply)
    await fillAndSubmit(user)

    expect(await screen.findByText(`Signed in as ${ADMIN_EMAIL}`)).toBeInTheDocument()
    expect(router.state.location.pathname).toBe('/admin')
  })

  it.each(['https://evil.com', '//evil.com', '/cart'])('ignores the unsafe redirectTo %s', async (redirectTo) => {
    const { user, router } = setup(tokenReply, `/admin/login?${new URLSearchParams({ redirectTo }).toString()}`)
    await fillAndSubmit(user)

    expect(await screen.findByRole('heading', { level: 1, name: 'Store administration' })).toBeInTheDocument()
    expect(router.state.location.pathname).toBe('/admin')
  })

  it('trims the email before sending it (the API rejects surrounding whitespace)', async () => {
    const { user, backend } = setup(tokenReply)
    await fillAndSubmit(user, `\t ${ADMIN_EMAIL}  `)

    await waitFor(() => expect(backend.requestsTo('POST /auth/admin/login')).toHaveLength(1))
    expect(backend.requestsTo('POST /auth/admin/login')[0]?.body).toEqual({ email: ADMIN_EMAIL, password: PASSWORD })
  })

  it.each([
    ['a token type other than Bearer', { accessToken: TOKEN, tokenType: 'Basic', expiresAt: '2030-01-01T00:00:00Z' }],
    ['an empty access token', { accessToken: '', tokenType: 'Bearer', expiresAt: '2030-01-01T00:00:00Z' }],
    ['an expiry that is not an ISO-8601 instant', { accessToken: TOKEN, tokenType: 'Bearer', expiresAt: 'tomorrow' }],
    ['no expiry', { accessToken: TOKEN, tokenType: 'Bearer' }],
  ])('stores no session and shows an error for a 200 with %s', async (_, body) => {
    const { user, router, backend } = setup(() => ok(body))
    await fillAndSubmit(user)

    expect(await screen.findByRole('alert')).toHaveTextContent('Something unexpected happened. Please try again.')
    expect(adminSessionStore.get()).toBeNull()
    expect(sessionStorage.length).toBe(0)
    expect(router.state.location.pathname).toBe('/admin/login')
    expect(backend.requestsTo('GET /admin/me')).toHaveLength(0)
  })

  it('shows one generic message for wrong credentials', async () => {
    const { user, router } = setup(() => problem(401, 'INVALID_CREDENTIALS'))
    await fillAndSubmit(user)

    expect(await screen.findByRole('alert')).toHaveTextContent('Email or password is incorrect.')
    expect(router.state.location.pathname).toBe('/admin/login')
    expect(adminSessionStore.get()).toBeNull()
    expect(screen.getByRole('button', { name: 'Sign in' })).toHaveFocus()
    // The password is never shown.
    expect(document.body).not.toHaveTextContent(PASSWORD)
  })

  it('says how many minutes to wait after too many attempts', async () => {
    const { user } = setup(() => tooManyAttempts(90))
    await fillAndSubmit(user)

    expect(await screen.findByRole('alert')).toHaveTextContent('Too many sign-in attempts. Try again in 2 minutes.')
  })

  it('asks to try again later after too many attempts when the wait is not given', async () => {
    const { user } = setup(() => problem(429, 'TOO_MANY_LOGIN_ATTEMPTS'))
    await fillAndSubmit(user)

    expect(await screen.findByRole('alert')).toHaveTextContent('Too many sign-in attempts. Try again later.')
  })

  it('maps server validation errors to the fields', async () => {
    const { user } = setup(() => ({
      status: 400,
      body: {
        ...(problem(400, 'VALIDATION_ERROR').body as object),
        errors: [{ field: 'email', message: 'must be a well-formed email address' }],
      },
    }))
    await fillAndSubmit(user)

    const email = screen.getByLabelText('Email')
    await waitFor(() => expect(email).toHaveAttribute('aria-invalid', 'true'))
    expect(email).toHaveAccessibleDescription('Check this value and try again.')
    expect(email).toHaveFocus()
  })

  it('explains a network failure with the shared error copy', async () => {
    const { user } = setup(() => {
      throw new AxiosError('Network Error', AxiosError.ERR_NETWORK)
    })
    await fillAndSubmit(user)

    expect(await screen.findByRole('alert')).toHaveTextContent(
      "We can't reach the server. Check your internet connection and try again.",
    )
  })

  it('disables the button and shows progress while signing in', async () => {
    const { user, backend } = setup(tokenReply)
    const held = backend.hold('POST /auth/admin/login')
    await fillAndSubmit(user)

    const button = await screen.findByRole('button', { name: 'Signing in…' })
    expect(button).toBeDisabled()
    await user.click(button)
    expect(backend.requestsTo('POST /auth/admin/login')).toHaveLength(1)

    held.release()
    expect(await screen.findByRole('heading', { level: 1, name: 'Store administration' })).toBeInTheDocument()
  })

  it('is translated, right to left, in Hebrew', async () => {
    const { i18n } = await import('@/shared/i18n/i18n')
    await i18n.changeLanguage('he')
    const { user } = setup(tokenReply)

    expect(await screen.findByRole('heading', { level: 1, name: 'כניסת מנהל' })).toBeInTheDocument()
    expect(document.documentElement).toHaveAttribute('dir', 'rtl')
    await user.click(screen.getByRole('button', { name: 'כניסה' }))
    expect(await screen.findByText('הזינו את כתובת האימייל.')).toBeInTheDocument()
  })
})
