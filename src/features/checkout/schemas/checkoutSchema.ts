import { z } from 'zod'
import { FULFILLMENT_METHODS, type CheckoutContact, type FulfillmentMethod, type StartPaymentRequest } from '../types/checkout'
import type { Money } from '@/shared/types/money'

/** Limits mirror the backend's validation of `POST /checkout/payments`. */
export const LIMITS = {
  fullNameMin: 2,
  fullNameMax: 100,
  emailMax: 254,
  cityMax: 100,
  streetMax: 150,
  houseNumberMax: 20,
  apartmentMax: 20,
  notesMax: 500,
} as const

export const PHONE_PATTERN = /^\+?[0-9 ()-]{7,20}$/
export const POSTAL_CODE_PATTERN = /^[0-9A-Za-z -]{3,10}$/

/** Messages are keys of the checkout namespace's `validation` group, translated when shown. */
export const VALIDATION_KEYS = [
  'fullNameRequired',
  'fullNameTooShort',
  'fullNameTooLong',
  'emailRequired',
  'emailInvalid',
  'emailTooLong',
  'phoneRequired',
  'phoneInvalid',
  'fulfillmentRequired',
  'cityRequired',
  'cityTooLong',
  'streetRequired',
  'streetTooLong',
  'houseNumberRequired',
  'houseNumberTooLong',
  'apartmentTooLong',
  'postalCodeInvalid',
  'notesTooLong',
  'invalid',
] as const

export type ValidationKey = (typeof VALIDATION_KEYS)[number]

export const isValidationKey = (value: unknown): value is ValidationKey =>
  typeof value === 'string' && (VALIDATION_KEYS as readonly string[]).includes(value)

const key = (value: ValidationKey) => value

const optionalText = (max: number, tooLong: ValidationKey) => z.string().trim().max(max, key(tooLong))

export const checkoutSchema = z
  .object({
    contact: z.object({
      fullName: z
        .string()
        .trim()
        .min(1, key('fullNameRequired'))
        .min(LIMITS.fullNameMin, key('fullNameTooShort'))
        .max(LIMITS.fullNameMax, key('fullNameTooLong')),
      email: z
        .string()
        .trim()
        .min(1, key('emailRequired'))
        .max(LIMITS.emailMax, key('emailTooLong'))
        .pipe(z.email(key('emailInvalid'))),
      phone: z.string().trim().min(1, key('phoneRequired')).regex(PHONE_PATTERN, key('phoneInvalid')),
    }),
    fulfillmentMethod: z.enum(FULFILLMENT_METHODS, { error: key('fulfillmentRequired') }),
    // Address fields are always present in the form; they are only required (and sent) for delivery.
    address: z.object({
      city: optionalText(LIMITS.cityMax, 'cityTooLong'),
      street: optionalText(LIMITS.streetMax, 'streetTooLong'),
      houseNumber: optionalText(LIMITS.houseNumberMax, 'houseNumberTooLong'),
      apartment: optionalText(LIMITS.apartmentMax, 'apartmentTooLong'),
      postalCode: z
        .string()
        .trim()
        .refine((value) => value === '' || POSTAL_CODE_PATTERN.test(value), key('postalCodeInvalid')),
      notes: optionalText(LIMITS.notesMax, 'notesTooLong'),
    }),
  })
  .superRefine((values, context) => {
    if (values.fulfillmentMethod !== 'DELIVERY') return
    const required: [keyof typeof values.address, ValidationKey][] = [
      ['city', 'cityRequired'],
      ['street', 'streetRequired'],
      ['houseNumber', 'houseNumberRequired'],
    ]
    for (const [field, message] of required) {
      if (values.address[field] === '') context.addIssue({ code: 'custom', path: ['address', field], message })
    }
  })

export type CheckoutFormInput = z.input<typeof checkoutSchema>
export type CheckoutFormValues = z.output<typeof checkoutSchema>

/** Initial form values; `contact` prefills the signed-in customer's details (still editable). */
export const emptyCheckoutForm = (method: FulfillmentMethod | undefined, contact: Partial<CheckoutContact> = {}): CheckoutFormInput => ({
  contact: { fullName: contact.fullName ?? '', email: contact.email ?? '', phone: contact.phone ?? '' },
  fulfillmentMethod: method as FulfillmentMethod,
  address: { city: '', street: '', houseNumber: '', apartment: '', postalCode: '', notes: '' },
})

const orUndefined = (value: string) => (value === '' ? undefined : value)

/** The request for validated form values: the address only for delivery, without blank optional fields. */
export function toStartPaymentRequest(values: CheckoutFormValues, expectedTotal: Money): StartPaymentRequest {
  const { address } = values
  return {
    contact: values.contact,
    fulfillmentMethod: values.fulfillmentMethod,
    ...(values.fulfillmentMethod === 'DELIVERY' && {
      address: {
        city: address.city,
        street: address.street,
        houseNumber: address.houseNumber,
        apartment: orUndefined(address.apartment),
        postalCode: orUndefined(address.postalCode),
        notes: orUndefined(address.notes),
      },
    }),
    expectedTotal,
  }
}

/** Form fields the backend may reject by name (its field paths match the request body). */
export const SERVER_FIELDS = [
  'contact.fullName',
  'contact.email',
  'contact.phone',
  'fulfillmentMethod',
  'address.city',
  'address.street',
  'address.houseNumber',
  'address.apartment',
  'address.postalCode',
  'address.notes',
] as const

export type ServerField = (typeof SERVER_FIELDS)[number]

export const isServerField = (field: string): field is ServerField => (SERVER_FIELDS as readonly string[]).includes(field)
