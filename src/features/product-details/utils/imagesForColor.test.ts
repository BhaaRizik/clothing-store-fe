import { describe, expect, it } from 'vitest'
import type { ProductImage } from '../types/productDetails'
import { imagesForColor } from './imagesForColor'

/** `color` is the color code the API tags an image with. */
const image = (name: string, color: string | null): ProductImage => ({ url: `https://cdn.example.com/${name}.jpg`, alt: name, color })

const images = [
  image('white-front', 'white'),
  image('detail', null),
  image('blue-front', 'light-blue'),
  image('white-back', 'white'),
  image('label', null),
]

const alts = (list: ProductImage[]) => list.map((i) => i.alt)

describe('imagesForColor', () => {
  it('returns all images in order when no color is selected', () => {
    expect(imagesForColor(images, null)).toBe(images)
  })

  it('returns images tagged with the color code, then untagged images, keeping API order', () => {
    expect(alts(imagesForColor(images, 'white'))).toEqual(['white-front', 'white-back', 'detail', 'label'])
    expect(alts(imagesForColor(images, 'light-blue'))).toEqual(['blue-front', 'detail', 'label'])
  })

  it('falls back to the full gallery when the color has no tagged images', () => {
    expect(imagesForColor(images, 'navy')).toBe(images)
  })

  it('matches the code exactly, never a display name', () => {
    expect(imagesForColor(images, 'White')).toBe(images)
    expect(imagesForColor(images, 'Light blue')).toBe(images)
    expect(imagesForColor(images, 'أبيض')).toBe(images)
  })

  it('returns only the tagged images when there are no untagged ones', () => {
    const tagged = [image('a', 'red'), image('b', 'navy')]
    expect(alts(imagesForColor(tagged, 'navy'))).toEqual(['b'])
  })

  it('returns an empty list for a product without images', () => {
    expect(imagesForColor([], 'navy')).toEqual([])
  })
})
