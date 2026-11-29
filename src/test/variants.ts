import type { ProductColor, ProductVariant } from '@/features/product-details/types/productDetails'

const HEX: Record<string, string> = { Navy: '#1f2a44', White: '#ffffff', Red: '#b0261c' }

/** The stable code the backend derives for a color name, e.g. `Light blue` → `light-blue`. */
export const colorCode = (name: string): string => name.trim().toLowerCase().replace(/\s+/g, '-')

/** A color from an English name: code derived from the name, hex looked up (null if unknown). */
export const color = (name: string): ProductColor => ({ code: colorCode(name), name, hexCode: HEX[name] ?? null })

/**
 * Builds a variant; `color` is an English name (code and hex derived), a full color (e.g. a localized name for a
 * known code), or null when the product has no colors.
 */
export function variant(id: string, colorOf: string | ProductColor | null, size: string | null, available = true): ProductVariant {
  return {
    id,
    size,
    color: colorOf === null ? null : typeof colorOf === 'string' ? color(colorOf) : colorOf,
    available,
  }
}
