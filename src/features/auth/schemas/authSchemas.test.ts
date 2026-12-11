import { describe, expect, it } from 'vitest'
import { customerTokenResponseSchema, registerSchema } from './authSchemas'

const valid = { fullName: 'Dana Levi', email: 'dana@example.com', password: 'correct horse', phone: '' }

const firstMessage = (values: Partial<typeof valid>) => {
  const result = registerSchema.safeParse({ ...valid, ...values })
  return result.success ? null : result.error.issues[0]?.message
}

describe('registerSchema (mirrors the backend)', () => {
  it('accepts valid values and trims the name, email and phone', () => {
    expect(registerSchema.parse({ ...valid, fullName: '  Dana Levi ', phone: ' +972 50-123-4567 ' })).toMatchObject({
      fullName: 'Dana Levi',
      phone: '+972 50-123-4567',
    })
  })

  it.each([
    ['', 'fullNameRequired'],
    ['   ', 'fullNameRequired'],
    ['A', 'fullNameTooShort'],
    [' A ', 'fullNameTooShort'],
    ['x'.repeat(101), 'fullNameTooLong'],
  ])('rejects the full name %j with %s', (fullName, message) => {
    expect(firstMessage({ fullName })).toBe(message)
  })

  it.each(['Al', 'x'.repeat(100), ` ${'x'.repeat(100)} `])('accepts a full name of 2 to 100 characters after trimming', (fullName) => {
    expect(firstMessage({ fullName })).toBeNull()
  })

  it.each(['', '+972 50-123-4567', '0501234567', '(03) 123-4567', '1234567', '+'.concat('1'.repeat(20))])(
    'accepts the phone %j',
    (phone) => {
      expect(firstMessage({ phone })).toBeNull()
    },
  )

  it.each(['123456', '1'.repeat(21), '++972501234567', '050.123.4567', 'phone 1234567', '050-123-4567 ext 2'])(
    'rejects the phone %j',
    (phone) => {
      expect(firstMessage({ phone })).toBe('phoneInvalid')
    },
  )

  it('accepts passwords of 8 to 128 characters (any characters, no byte cap) and rejects others', () => {
    expect(firstMessage({ password: 'x'.repeat(8) })).toBeNull()
    expect(firstMessage({ password: 'x'.repeat(128) })).toBeNull()
    expect(firstMessage({ password: 'ש'.repeat(128) })).toBeNull()
    expect(firstMessage({ password: 'x'.repeat(7) })).toBe('passwordTooShort')
    expect(firstMessage({ password: 'x'.repeat(129) })).toBe('passwordTooLong')
  })
})

describe('customerTokenResponseSchema', () => {
  it('rejects a token response that is not a bearer token with an instant expiry', () => {
    const ok = { accessToken: 't', tokenType: 'Bearer', expiresAt: '2026-12-11T10:00:00Z' }
    expect(customerTokenResponseSchema.safeParse(ok).success).toBe(true)
    expect(customerTokenResponseSchema.safeParse({ ...ok, tokenType: 'Basic' }).success).toBe(false)
    expect(customerTokenResponseSchema.safeParse({ ...ok, accessToken: '' }).success).toBe(false)
    expect(customerTokenResponseSchema.safeParse({ ...ok, expiresAt: 'tomorrow' }).success).toBe(false)
  })
})
