import { isApiError } from '@/shared/api/apiError'

export type SignInField = 'email' | 'password'
export type RegisterField = 'fullName' | 'email' | 'password' | 'phone'

/** How a failed sign-in is presented. */
export type SignInFailure =
  | { kind: 'invalidCredentials' }
  | { kind: 'tooManyAttempts'; minutes: number | null }
  | { kind: 'fields'; fields: SignInField[] }
  | { kind: 'unexpected'; error: unknown }

/** How a failed registration is presented. */
export type RegisterFailure =
  | { kind: 'emailTaken' }
  | { kind: 'fields'; fields: RegisterField[] }
  | { kind: 'unexpected'; error: unknown }

const SIGN_IN_FIELDS: readonly string[] = ['email', 'password'] satisfies SignInField[]
const REGISTER_FIELDS: readonly string[] = ['fullName', 'email', 'password', 'phone'] satisfies RegisterField[]

/** Whole minutes to wait, rounded up (at least 1); null when the server did not say. */
export function minutesToWait(retryAfterSeconds: unknown): number | null {
  if (typeof retryAfterSeconds !== 'number' || !Number.isFinite(retryAfterSeconds) || retryAfterSeconds < 0) return null
  return Math.max(1, Math.ceil(retryAfterSeconds / 60))
}

function rejectedFields<T extends string>(error: unknown, known: readonly string[]): T[] {
  if (!isApiError(error) || error.status !== 400 || error.code !== 'VALIDATION_ERROR') return []
  return [...new Set(error.fieldErrors.map(({ field }) => field).filter((field) => known.includes(field)))] as T[]
}

export function toSignInFailure(error: unknown): SignInFailure {
  if (!isApiError(error)) return { kind: 'unexpected', error }
  if (error.status === 401) return { kind: 'invalidCredentials' }
  if (error.status === 429) return { kind: 'tooManyAttempts', minutes: minutesToWait(error.extensions.retryAfterSeconds) }
  const fields = rejectedFields<SignInField>(error, SIGN_IN_FIELDS)
  return fields.length > 0 ? { kind: 'fields', fields } : { kind: 'unexpected', error }
}

export function toRegisterFailure(error: unknown): RegisterFailure {
  if (!isApiError(error)) return { kind: 'unexpected', error }
  if (error.status === 409 && error.code === 'EMAIL_ALREADY_REGISTERED') return { kind: 'emailTaken' }
  const fields = rejectedFields<RegisterField>(error, REGISTER_FIELDS)
  return fields.length > 0 ? { kind: 'fields', fields } : { kind: 'unexpected', error }
}

/** The backend no longer accepts the customer's token. */
export const isUnauthorized = (error: unknown): boolean => isApiError(error) && error.status === 401
