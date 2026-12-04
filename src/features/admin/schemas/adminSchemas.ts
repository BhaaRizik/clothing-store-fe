import { z } from 'zod'

export const EMAIL_MAX_LENGTH = 254
export const PASSWORD_MAX_LENGTH = 128

/** Messages are keys of the admin namespace's `validation` group, translated when shown. */
export const VALIDATION_KEYS = [
  'emailRequired',
  'emailInvalid',
  'emailTooLong',
  'passwordRequired',
  'passwordTooLong',
  'invalid',
] as const

export type ValidationKey = (typeof VALIDATION_KEYS)[number]

export const isValidationKey = (value: unknown): value is ValidationKey =>
  typeof value === 'string' && (VALIDATION_KEYS as readonly string[]).includes(value)

export const adminLoginSchema = z.object({
  email: z
    .string()
    .trim()
    .min(1, 'emailRequired' satisfies ValidationKey)
    .max(EMAIL_MAX_LENGTH, 'emailTooLong' satisfies ValidationKey)
    .pipe(z.email('emailInvalid' satisfies ValidationKey)),
  password: z
    .string()
    .min(1, 'passwordRequired' satisfies ValidationKey)
    .max(PASSWORD_MAX_LENGTH, 'passwordTooLong' satisfies ValidationKey),
})

export type AdminLoginFormInput = z.input<typeof adminLoginSchema>
export type AdminLoginFormValues = z.output<typeof adminLoginSchema>

/** The token response is checked before it is stored: an unusable token must not become a session. */
export const adminTokenResponseSchema = z.object({
  accessToken: z.string().min(1),
  tokenType: z.literal('Bearer'),
  expiresAt: z.iso.datetime({ offset: true }),
})

export const adminProfileSchema = z.object({
  id: z.string(),
  email: z.string(),
  role: z.literal('ADMIN'),
})
