import { z } from 'zod'
import type { AdminVariant } from '../types/adminCatalog'
import { key, MAX_LENGTH, optionalText, requiredLocalized, SLUG_PATTERN, stockQuantitySchema, wholeNumberSchema } from './fieldRules'

/** Sizes a variant may have; an empty size means "one size". */
export const ALLOWED_SIZES = [
  'XS',
  'S',
  'M',
  'L',
  'XL',
  'XXL',
  ...Array.from({ length: 13 }, (_, index) => String(35 + index)),
] as const

const isAllowedSize = (value: string) => value === '' || (ALLOWED_SIZES as readonly string[]).includes(value)

const HEX_COLOR = /^#[0-9a-fA-F]{6}$/

/**
 * A variant (one size/color combination). The stock and the status of an existing variant are changed with their
 * own controls, so `stockQuantity` and `active` are only sent when creating it.
 */
export const variantFormSchema = z.object({
  sku: z.string().trim().min(1, key('required')).max(MAX_LENGTH.sku, key('tooLong')),
  size: z.string().refine(isAllowedSize, key('sizeInvalid')),
  colorCode: z
    .string()
    .trim()
    .min(1, key('required'))
    .max(MAX_LENGTH.colorCode, key('tooLong'))
    .regex(SLUG_PATTERN, key('colorCodeInvalid')),
  colorName: requiredLocalized(MAX_LENGTH.colorName),
  hexCode: optionalText(7).refine((value) => value === '' || HEX_COLOR.test(value), key('hexInvalid')),
  displayOrder: wholeNumberSchema,
  stockQuantity: stockQuantitySchema,
  active: z.boolean(),
})

export type VariantFormInput = z.input<typeof variantFormSchema>
export type VariantFormValues = z.output<typeof variantFormSchema>

export const EMPTY_VARIANT_FORM: VariantFormInput = {
  sku: '',
  size: '',
  colorCode: '',
  colorName: { he: '', en: '', ar: '' },
  hexCode: '',
  displayOrder: '0',
  stockQuantity: '0',
  active: true,
}

export const variantFormValuesOf = (variant: AdminVariant): VariantFormInput => ({
  sku: variant.sku,
  size: variant.size ?? '',
  colorCode: variant.color.code,
  colorName: variant.color.name,
  hexCode: variant.color.hexCode ?? '',
  displayOrder: String(variant.displayOrder),
  stockQuantity: String(variant.stockQuantity),
  active: variant.active,
})
