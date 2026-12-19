import { z } from 'zod'

// Client-side checks mirroring the backend's rules, so most mistakes are shown before anything is sent.
// The backend stays authoritative: its 400/409 answers are shown on the fields too.

/** Messages are keys of the adminCatalog namespace's `validation` group, translated when shown. */
export const VALIDATION_KEYS = [
  'required',
  'tooLong',
  'slugInvalid',
  'imageUrlInvalid',
  'wholeNumberInvalid',
  'stockInvalid',
  'priceInvalid',
  'salePriceNotLower',
  'categoryRequired',
  'hexInvalid',
  'sizeInvalid',
  'colorCodeInvalid',
  'slugTaken',
  'skuTaken',
  'variantExists',
  'categoryMissing',
  'categoryInactiveForActiveProduct',
] as const

export type ValidationKey = (typeof VALIDATION_KEYS)[number]

export const isValidationKey = (value: unknown): value is ValidationKey =>
  typeof value === 'string' && (VALIDATION_KEYS as readonly string[]).includes(value)

export const key = (value: ValidationKey) => value

export const MAX_LENGTH = {
  slug: 200,
  name: 200,
  description: 5000,
  url: 2048,
  brand: 100,
  alt: 300,
  sku: 64,
  colorCode: 50,
  colorName: 100,
} as const

/** Lowercase letters and digits in hyphen-separated groups, e.g. `summer-dresses`. */
export const SLUG_PATTERN = /^[a-z0-9]+(?:-[a-z0-9]+)*$/

const requiredText = (max: number) => z.string().trim().min(1, key('required')).max(max, key('tooLong'))

export const optionalText = (max: number) => z.string().trim().max(max, key('tooLong'))

/** A name that must be given in every language. */
export const requiredLocalized = (max: number) => z.object({ he: requiredText(max), en: requiredText(max), ar: requiredText(max) })

/** A text that may be left empty in any language. */
export const optionalLocalized = (max: number) => z.object({ he: optionalText(max), en: optionalText(max), ar: optionalText(max) })

export const slugSchema = requiredText(MAX_LENGTH.slug).regex(SLUG_PATTERN, key('slugInvalid'))

const hasSpaceOrControl = (value: string): boolean =>
  /\s/.test(value) ||
  [...value].some((char) => {
    const code = char.charCodeAt(0)
    return code < 0x20 || code === 0x7f
  })

/**
 * An image address the store can show: an absolute `https://` URL or a path of the backend's `/images/` folder.
 * Anything else (`http:`, `javascript:`, `data:`, protocol-relative `//host`, other paths) is refused.
 */
export function isAllowedImageUrl(value: string): boolean {
  if (value.length === 0 || value.length > MAX_LENGTH.url || hasSpaceOrControl(value)) return false
  if (value.startsWith('/images/')) return !value.includes('..') && !value.includes('\\')
  if (!value.startsWith('https://')) return false
  try {
    const url = new URL(value)
    return url.protocol === 'https:' && url.hostname.length > 0
  } catch {
    return false
  }
}

export const imageUrlSchema = z.string().trim().min(1, key('required')).refine(isAllowedImageUrl, key('imageUrlInvalid'))

/** An image URL that may be left empty. */
export const optionalImageUrlSchema = z
  .string()
  .trim()
  .refine((value) => value === '' || isAllowedImageUrl(value), key('imageUrlInvalid'))

const WHOLE_NUMBER = /^\d{1,9}$/

/** A whole number >= 0 typed into a text field; the output is a number. */
export const wholeNumberSchema = z
  .string()
  .trim()
  .min(1, key('required'))
  .regex(WHOLE_NUMBER, key('wholeNumberInvalid'))
  .transform(Number)

export const MAX_STOCK_QUANTITY = 1_000_000

export const stockQuantitySchema = z
  .string()
  .trim()
  .min(1, key('required'))
  .regex(WHOLE_NUMBER, key('stockInvalid'))
  .transform(Number)
  .refine((value) => value <= MAX_STOCK_QUANTITY, key('stockInvalid'))
