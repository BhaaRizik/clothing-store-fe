import { describe, expect, it } from 'vitest'
import { ApiError } from '@/shared/api/apiError'
import { minutesToWait, toLoginFailure } from './loginFailure'

const apiError = (status: number, code: string, init: Partial<ConstructorParameters<typeof ApiError>[0]> = {}) =>
  new ApiError({ status, code, message: code, ...init })

describe('toLoginFailure', () => {
  it('reports invalid credentials without saying which part was wrong', () => {
    expect(toLoginFailure(apiError(401, 'INVALID_CREDENTIALS'))).toEqual({ kind: 'invalidCredentials' })
  })

  it('reports the wait in minutes after too many attempts', () => {
    const error = apiError(429, 'TOO_MANY_LOGIN_ATTEMPTS', { extensions: { retryAfterSeconds: 61 } })
    expect(toLoginFailure(error)).toEqual({ kind: 'tooManyAttempts', minutes: 2 })
  })

  it('maps validation errors of the form fields to the fields', () => {
    const error = apiError(400, 'VALIDATION_ERROR', {
      fieldErrors: [
        { field: 'password', message: 'size must be between 1 and 128' },
        { field: 'email', message: 'must be a well-formed email address' },
        { field: 'email', message: 'must not be blank' },
      ],
    })
    expect(toLoginFailure(error)).toEqual({ kind: 'fields', fields: ['password', 'email'] })
  })

  it('treats validation errors on unknown fields and other failures as unexpected', () => {
    const unknownField = apiError(400, 'VALIDATION_ERROR', { fieldErrors: [{ field: 'body', message: 'unreadable' }] })
    expect(toLoginFailure(unknownField).kind).toBe('unexpected')
    expect(toLoginFailure(apiError(0, 'NETWORK_ERROR')).kind).toBe('unexpected')
    expect(toLoginFailure(new Error('boom')).kind).toBe('unexpected')
  })
})

describe('minutesToWait', () => {
  it.each([
    [0, 1],
    [1, 1],
    [60, 1],
    [61, 2],
    [900, 15],
  ])('rounds %i seconds up to %i minutes', (seconds, minutes) => {
    expect(minutesToWait(seconds)).toBe(minutes)
  })

  it.each([undefined, null, '60', -1, Number.NaN])('is unknown for %s', (value) => {
    expect(minutesToWait(value)).toBeNull()
  })
})
