export const SIGN_IN_PATH = '/sign-in'
export const REGISTER_PATH = '/register'
export const ACCOUNT_HOME_PATH = '/account/orders'
export const REDIRECT_PARAM = 'redirect'

/** Same-origin path: no scheme, no `//host` or `/\host`, no whitespace or control characters. */
const INTERNAL_PATH = /^\/(?![/\\])[^\s\p{Cc}\\]*$/u
const EXCLUDED_AREAS = [/^\/admin(?=[/?#]|$)/, /^\/sign-in(?=[/?#]|$)/, /^\/register(?=[/?#]|$)/]

const decodeSegment = (segment: string): string | null => {
  try {
    return decodeURIComponent(segment)
  } catch {
    return null
  }
}

const hasDotSegment = (pathname: string): boolean =>
  pathname.split('/').some((segment) => {
    const decoded = decodeSegment(segment)
    return decoded === null || decoded === '.' || decoded === '..'
  })

/**
 * Where to go after signing in or registering: `value` when it is an internal storefront path (not the admin area,
 * not the sign-in or register page), otherwise My orders. Prevents open redirects through `?redirect=`.
 */
export function safeCustomerRedirect(value: string | null | undefined): string {
  if (typeof value !== 'string' || !INTERNAL_PATH.test(value)) return ACCOUNT_HOME_PATH
  const pathname = value.split(/[?#]/, 1)[0] ?? ''
  if (hasDotSegment(pathname) || EXCLUDED_AREAS.some((area) => area.test(pathname))) return ACCOUNT_HOME_PATH
  return value
}

const withRedirect = (path: string, redirect?: string | null) =>
  redirect ? `${path}?${new URLSearchParams({ [REDIRECT_PARAM]: redirect }).toString()}` : path

/** The sign-in page, remembering the page to return to when given. */
export const signInPath = (redirect?: string | null): string => withRedirect(SIGN_IN_PATH, redirect)

/** The register page, remembering the page to return to when given. */
export const registerPath = (redirect?: string | null): string => withRedirect(REGISTER_PATH, redirect)
