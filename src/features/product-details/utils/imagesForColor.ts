import type { ProductImage } from '../types/productDetails'

/**
 * Gallery images for the selected color code: images tagged with that code, then untagged images, in API order.
 * With no color selected, or no image tagged with it, the full default gallery is returned (never emptied).
 * Codes do not depend on the content language, so the gallery is the same in every language.
 */
export function imagesForColor(images: ProductImage[], colorCode: string | null): ProductImage[] {
  if (colorCode === null) return images
  const tagged = images.filter((image) => image.color === colorCode)
  if (tagged.length === 0) return images
  return [...tagged, ...images.filter((image) => image.color === null)]
}
