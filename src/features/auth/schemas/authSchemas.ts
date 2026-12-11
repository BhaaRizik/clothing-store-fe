import { z } from 'zod'

export const AUTH_LIMITS = {
  fullNameMin: 2,
  fullNameMax: 100,
  emailMax: 254,
  passwordMin: 8,
  passwordMax: 128,
} as const

/** The backend's phone rule (ValidationConstants.PHONE_REGEX): 7–20 digits, spaces, parentheses or hyphens, optional leading +. */
export const PHONE_PATTERN = /^\+?[0-9 ()-]{7,20}$/

/** Messages are keys of the auth namespace's `validation` group, translated when shown. */
export const VALIDATION_KEYS = [
  'fullNameRequired',
  'fullNameTooShort',
  'fullNameTooLong',
  'emailRequired',
  'emailInvalid',
  'emailTooLong',
  'emailTaken',
  'passwordRequired',
  'passwordTooShort',
  'passwordTooLong',
  'phoneInvalid',
  'invalid',
] as const

export type ValidationKey = (typeof VALIDATION_KEYS)[number]

export const isValidationKey = (value: unknown): value is ValidationKey =>
  typeof value === 'string' && (VALIDATION_KEYS as readonly string[]).includes(value)

const key = (value: ValidationKey) => value

const emailSchema = z
  .string()
  .trim()
  .min(1, key('emailRequired'))
  .max(AUTH_LIMITS.emailMax, key('emailTooLong'))
  .pipe(z.email(key('emailInvalid')))

/** Sign-in checks only presence and length: the password rules are the backend's to enforce at registration. */
export const signInSchema = z.object({
  email: emailSchema,
  password: z.string().min(1, key('passwordRequired')).max(AUTH_LIMITS.passwordMax, key('passwordTooLong')),
})

export type SignInFormInput = z.input<typeof signInSchema>
export type SignInFormValues = z.output<typeof signInSchema>

/**
 * Mirrors the backend's registration rules: full name 2–100 characters after trimming, password 8–128 characters
 * (no composition rules, no byte cap), phone optional but matching the backend's pattern when given.
 */
export const registerSchema = z.object({
  fullName: z
    .string()
    .trim()
    .min(1, key('fullNameRequired'))
    .min(AUTH_LIMITS.fullNameMin, key('fullNameTooShort'))
    .max(AUTH_LIMITS.fullNameMax, key('fullNameTooLong')),
  email: emailSchema,
  password: z
    .string()
    .min(1, key('passwordRequired'))
    .min(AUTH_LIMITS.passwordMin, key('passwordTooShort'))
    .max(AUTH_LIMITS.passwordMax, key('passwordTooLong')),
  phone: z
    .string()
    .trim()
    .refine((value) => value === '' || PHONE_PATTERN.test(value), key('phoneInvalid')),
})

export type RegisterFormInput = z.input<typeof registerSchema>
export type RegisterFormValues = z.output<typeof registerSchema>

/** The token response is checked before it is stored: an unusable token must not become a session. */
export const customerTokenResponseSchema = z.object({
  accessToken: z.string().min(1),
  tokenType: z.literal('Bearer'),
  expiresAt: z.iso.datetime({ offset: true }),
})

export const customerProfileSchema = z.object({
  fullName: z.string(),
  email: z.string(),
  phone: z.string().nullable(),
})
