import type { AdminCategory } from '@/features/admin-catalog/types/adminCatalog'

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
