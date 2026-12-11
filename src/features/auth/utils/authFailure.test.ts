import { describe, expect, it } from 'vitest'
import { ApiError } from '@/shared/api/apiError'
import { toRegisterFailure, toSignInFailure } from './authFailure'

const apiError = (status: number, code: string, init: Partial<ConstructorParameters<typeof ApiError>[0]> = {}) =>
  new ApiError({ status, code, message: code, ...init })

describe('toSignInFailure', () => {
  it('maps 401, 429 (with minutes) and field errors', () => {
    expect(toSignInFailure(apiError(401, 'INVALID_CREDENTIALS'))).toEqual({ kind: 'invalidCredentials' })
    expect(toSignInFailure(apiError(429, 'TOO_MANY_LOGIN_ATTEMPTS', { extensions: { retryAfterSeconds: 61 } }))).toEqual({
      kind: 'tooManyAttempts',
      minutes: 2,
    })
    expect(toSignInFailure(apiError(429, 'TOO_MANY_LOGIN_ATTEMPTS'))).toEqual({ kind: 'tooManyAttempts', minutes: null })
    expect(
      toSignInFailure(apiError(400, 'VALIDATION_ERROR', { fieldErrors: [{ field: 'email', message: 'bad' }, { field: 'x', message: 'y' }] })),
    ).toEqual({ kind: 'fields', fields: ['email'] })
    expect(toSignInFailure(apiError(500, 'HTTP_500')).kind).toBe('unexpected')
  })
})

describe('toRegisterFailure', () => {
  it('maps the duplicate email, known field errors, and anything else as unexpected', () => {
    expect(toRegisterFailure(apiError(409, 'EMAIL_ALREADY_REGISTERED'))).toEqual({ kind: 'emailTaken' })
    expect(
      toRegisterFailure(
        apiError(400, 'VALIDATION_ERROR', {
          fieldErrors: [
            { field: 'phone', message: 'invalid' },
            { field: 'fullName', message: 'blank' },
            { field: 'phone', message: 'again' },
          ],
        }),
      ),
    ).toEqual({ kind: 'fields', fields: ['phone', 'fullName'] })
    expect(toRegisterFailure(apiError(400, 'VALIDATION_ERROR', { fieldErrors: [{ field: 'body', message: 'x' }] })).kind).toBe('unexpected')
    expect(toRegisterFailure(apiError(409, 'OTHER')).kind).toBe('unexpected')
    expect(toRegisterFailure(new Error('boom')).kind).toBe('unexpected')
  })
})
