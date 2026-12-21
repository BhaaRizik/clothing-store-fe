import type {
  AdminCategory,
  AdminProductDetails,
  AdminProductPage,
  AdminProductSummary,
  AdminVariant,
} from '@/features/admin-catalog/types/adminCatalog'
import { ils } from './fixtures'

export function makeAdminCategory(overrides: Partial<AdminCategory> = {}): AdminCategory {
  return {
    id: 'cat-1',
    slug: 'women',
    name: { he: 'נשים', en: 'Women', ar: 'نساء' },
    description: { he: '', en: 'Dresses, tops and more', ar: '' },
    imageUrl: '/images/catalog/women.svg',
    displayOrder: 1,
    active: true,
    productCount: 5,
    activeProductCount: 3,
    createdAt: '2026-12-01T10:00:00Z',
    updatedAt: '2026-12-02T10:00:00Z',
    ...overrides,
  }
}

export const menCategory = (overrides: Partial<AdminCategory> = {}) =>
  makeAdminCategory({
    id: 'cat-2',
    slug: 'men',
    name: { he: 'גברים', en: 'Men', ar: 'رجال' },
    description: { he: '', en: '', ar: '' },
    imageUrl: null,
    displayOrder: 2,
    active: false,
    productCount: 0,
    activeProductCount: 0,
    ...overrides,
  })

export const PRODUCT_ID = 'prod-1'

export function makeAdminProductSummary(overrides: Partial<AdminProductSummary> = {}): AdminProductSummary {
  return {
    id: PRODUCT_ID,
    slug: 'linen-shirt',
    name: 'Linen Shirt',
    categoryId: 'cat-1',
    categoryName: 'Women',
    basePrice: ils('149.90'),
    salePrice: ils('119.90'),
    active: true,
    featured: true,
    variantCount: 2,
    totalStock: 7,
    updatedAt: '2026-12-05T10:00:00Z',
    ...overrides,
  }
}

export function makeAdminProductPage(items: AdminProductSummary[], overrides: Partial<AdminProductPage> = {}): AdminProductPage {
  return { items, page: 0, size: 20, totalItems: items.length, totalPages: items.length > 0 ? 1 : 0, ...overrides }
}

export function makeAdminVariant(overrides: Partial<AdminVariant> = {}): AdminVariant {
  return {
    id: 'var-1',
    sku: 'LS-NAVY-M',
    size: 'M',
    color: { code: 'navy', name: { he: 'כחול כהה', en: 'Navy', ar: 'كحلي' }, hexCode: '#1f2a44' },
    stockQuantity: 5,
    active: true,
    displayOrder: 1,
    updatedAt: '2026-12-05T10:00:00Z',
    ...overrides,
  }
}

export function makeAdminProductDetails(overrides: Partial<AdminProductDetails> = {}): AdminProductDetails {
  return {
    id: PRODUCT_ID,
    slug: 'linen-shirt',
    name: { he: 'חולצת פשתן', en: 'Linen Shirt', ar: 'قميص كتان' },
    description: { he: '', en: 'Breathable linen.', ar: '' },
    categoryId: 'cat-1',
    brand: 'Northwind',
    images: [{ url: '/images/catalog/linen-shirt.svg', alt: { he: '', en: 'Linen shirt, front', ar: '' }, color: null }],
    basePrice: ils('149.90'),
    salePrice: ils('119.90'),
    active: false,
    featured: false,
    createdAt: '2026-12-01T10:00:00Z',
    updatedAt: '2026-12-05T10:00:00Z',
    variants: [makeAdminVariant()],
    ...overrides,
  }
}
