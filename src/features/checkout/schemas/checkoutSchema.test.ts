import { describe, expect, it } from 'vitest'
import { ils } from '@/test/fixtures'
import { checkoutSchema, emptyCheckoutForm, toStartPaymentRequest, type CheckoutFormInput } from './checkoutSchema'

const valid = (overrides: Partial<CheckoutFormInput> = {}): CheckoutFormInput => ({
  ...emptyCheckoutForm('PICKUP'),
  contact: { fullName: 'Dana Levi', email: 'dana@example.com', phone: '+972 50-123-4567' },
  ...overrides,
})

const issues = (input: CheckoutFormInput) => {
  const result = checkoutSchema.safeParse(input)
  return result.success ? {} : Object.fromEntries(result.error.issues.map((issue) => [issue.path.join('.'), issue.message]))
}

describe('checkoutSchema', () => {
  it('accepts pickup without an address', () => {
    expect(checkoutSchema.safeParse(valid()).success).toBe(true)
  })

  it('requires city, street and house number only for delivery', () => {
    expect(issues(valid({ fulfillmentMethod: 'DELIVERY' }))).toEqual({
      'address.city': 'cityRequired',
      'address.street': 'streetRequired',
      'address.houseNumber': 'houseNumberRequired',
    })
  })

  it('mirrors the server limits', () => {
    expect(
      issues(
        valid({
          contact: { fullName: 'D', email: `${'a'.repeat(250)}@x.io`, phone: '12-34' },
          address: { city: 'c'.repeat(101), street: 's', houseNumber: '1', apartment: 'a'.repeat(21), postalCode: '!!', notes: 'n'.repeat(501) },
        }),
      ),
    ).toEqual({
      'contact.fullName': 'fullNameTooShort',
      'contact.email': 'emailTooLong',
      'contact.phone': 'phoneInvalid',
      'address.city': 'cityTooLong',
      'address.apartment': 'apartmentTooLong',
      'address.postalCode': 'postalCodeInvalid',
      'address.notes': 'notesTooLong',
    })
  })

  it('builds the request: trimmed values, address only for delivery, no blank optional fields', () => {
    const delivery = checkoutSchema.parse(
      valid({
        fulfillmentMethod: 'DELIVERY',
        address: { city: ' Haifa ', street: 'Herzl', houseNumber: '12', apartment: '', postalCode: '3303112', notes: '' },
      }),
    )
    expect(toStartPaymentRequest(delivery, ils('324.70'))).toEqual({
      contact: { fullName: 'Dana Levi', email: 'dana@example.com', phone: '+972 50-123-4567' },
      fulfillmentMethod: 'DELIVERY',
      address: { city: 'Haifa', street: 'Herzl', houseNumber: '12', apartment: undefined, postalCode: '3303112', notes: undefined },
      expectedTotal: ils('324.70'),
    })

    const pickup = checkoutSchema.parse(valid({ address: { ...emptyCheckoutForm('PICKUP').address, city: 'Haifa' } }))
    expect(toStartPaymentRequest(pickup, ils('299.80'))).not.toHaveProperty('address')
  })
})
