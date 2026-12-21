import { z } from 'zod'
import type { AdminProductDetails } from '../types/adminCatalog'
import {
  imageUrlSchema,
  key,
  MAX_LENGTH,
  optionalLocalized,
  optionalText,
  requiredLocalized,
  slugSchema,
} from './fieldRules'

/** A positive amount with at most 2 decimals, as typed (e.g. `129.90`). */
const PRICE = /^\d{1,7}(?:\.\d{1,2})?$/

const toCents = (value: string) => Math.round(Number(value) * 100)

export const isPrice = (value: string): boolean => PRICE.test(value) && toCents(value) > 0

const priceSchema = z.string().trim().min(1, key('required')).refine(isPrice, key('priceInvalid'))

const optionalPriceSchema = z
  .string()
  .trim()
  .refine((value) => value === '' || isPrice(value), key('priceInvalid'))

export const productImageFormSchema = z.object({
  url: imageUrlSchema,
  alt: optionalLocalized(MAX_LENGTH.alt),
  /** A variant color code, or empty for an image shown with every color. */
  color: z.string().trim(),
})

/**
 * The product form. When editing, the slug is shown read-only (it cannot change after creation). Status is changed
 * with its own control: a new product is always created inactive.
 */
export const productFormSchema = z
  .object({
    slug: slugSchema,
    name: requiredLocalized(MAX_LENGTH.name),
    description: optionalLocalized(MAX_LENGTH.description),
    categoryId: z.string().min(1, key('categoryRequired')),
    brand: optionalText(MAX_LENGTH.brand),
    basePrice: priceSchema,
    salePrice: optionalPriceSchema,
    featured: z.boolean(),
    images: z.array(productImageFormSchema),
  })
  .refine(({ basePrice, salePrice }) => salePrice === '' || toCents(salePrice) < toCents(basePrice), {
    path: ['salePrice'],
    message: key('salePriceNotLower'),
  })

export type ProductImageFormInput = z.input<typeof productImageFormSchema>
export type ProductFormInput = z.input<typeof productFormSchema>
export type ProductFormValues = z.output<typeof productFormSchema>

const emptyLocalized = () => ({ he: '', en: '', ar: '' })

export const EMPTY_PRODUCT_IMAGE: ProductImageFormInput = { url: '', alt: emptyLocalized(), color: '' }

export const EMPTY_PRODUCT_FORM: ProductFormInput = {
  slug: '',
  name: emptyLocalized(),
  description: emptyLocalized(),
  categoryId: '',
  brand: '',
  basePrice: '',
  salePrice: '',
  featured: false,
  images: [],
}

export const productFormValuesOf = (product: AdminProductDetails): ProductFormInput => ({
  slug: product.slug,
  name: product.name,
  description: product.description,
  categoryId: product.categoryId,
  brand: product.brand ?? '',
  basePrice: product.basePrice.amount,
  salePrice: product.salePrice?.amount ?? '',
  featured: product.featured,
  images: product.images.map((image) => ({ url: image.url, alt: image.alt, color: image.color ?? '' })),
})
