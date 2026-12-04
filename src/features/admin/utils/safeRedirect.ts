export const ADMIN_HOME_PATH = '/admin'
export const ADMIN_LOGIN_PATH = '/admin/login'

/** Same-origin path: no scheme, no `//host` or `/\host`, no whitespace or control characters. */
const INTERNAL_PATH = /^\/(?![/\\])[^\s\p{Cc}\\]*$/u
const ADMIN_AREA = /^\/admin(?=[/?#]|$)/

const decodeSegment = (segment: string): string | null => {
  try {
    return decodeURIComponent(segment)
  } catch {
    return null
  }
}

/** `/admin/../cart` (or its percent-encoded form) would leave the admin area once resolved. */
const hasDotSegment = (pathname: string): boolean =>
  pathname.split('/').some((segment) => {
    const decoded = decodeSegment(segment)
    return decoded === null || decoded === '.' || decoded === '..'
  })

/**
 * Where to go after signing in: `value` when it is an internal path inside the admin area (other than the login
 * page), otherwise `/admin`. Prevents open redirects through `?redirectTo=`.
 */
export function safeAdminRedirect(value: string | null | undefined): string {
  if (typeof value !== 'string' || !INTERNAL_PATH.test(value) || !ADMIN_AREA.test(value)) return ADMIN_HOME_PATH
  const pathname = value.split(/[?#]/, 1)[0] ?? ''
  if (hasDotSegment(pathname) || pathname.replace(/\/+$/, '') === ADMIN_LOGIN_PATH) return ADMIN_HOME_PATH
  return value
}

/** The login page, remembering `redirectTo` (the admin page to return to) when given. */
export function adminLoginPath(redirectTo?: string): string {
  if (!redirectTo) return ADMIN_LOGIN_PATH
  return `${ADMIN_LOGIN_PATH}?${new URLSearchParams({ redirectTo }).toString()}`
}
