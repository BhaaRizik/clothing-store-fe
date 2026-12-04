import { isApiError } from '@/shared/api/apiError'

export type LoginField = 'email' | 'password'

/** How a failed sign-in is presented. */
export type LoginFailure =
  | { kind: 'invalidCredentials' }
  | { kind: 'tooManyAttempts'; minutes: number | null }
  | { kind: 'fields'; fields: LoginField[] }
  | { kind: 'unexpected'; error: unknown }

const LOGIN_FIELDS: readonly string[] = ['email', 'password'] satisfies LoginField[]

const isLoginField = (field: string): field is LoginField => LOGIN_FIELDS.includes(field)

/** Whole minutes to wait, rounded up (at least 1); null when the server did not say. */
export function minutesToWait(retryAfterSeconds: unknown): number | null {
  if (typeof retryAfterSeconds !== 'number' || !Number.isFinite(retryAfterSeconds) || retryAfterSeconds < 0) return null
  return Math.max(1, Math.ceil(retryAfterSeconds / 60))
}

export function toLoginFailure(error: unknown): LoginFailure {
  if (!isApiError(error)) return { kind: 'unexpected', error }
  if (error.status === 401) return { kind: 'invalidCredentials' }
  if (error.status === 429) return { kind: 'tooManyAttempts', minutes: minutesToWait(error.extensions.retryAfterSeconds) }
  if (error.status === 400 && error.code === 'VALIDATION_ERROR') {
    const fields = [...new Set(error.fieldErrors.map(({ field }) => field).filter(isLoginField))]
    if (fields.length > 0) return { kind: 'fields', fields }
  }
  return { kind: 'unexpected', error }
}
