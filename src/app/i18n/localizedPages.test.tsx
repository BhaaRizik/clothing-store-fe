import { act, screen, within } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import { getProducts } from '@/features/catalog/api/productApi'
import { getCategories, getCategory } from '@/features/categories/api/categoryApi'
import { getPromotions } from '@/features/home/api/promotionApi'
import { getProductDetails } from '@/features/product-details/api/productDetailsApi'
import { i18n } from '@/shared/i18n/i18n'
import type { Language } from '@/shared/i18n/language'
import { ils, makeCategory } from '@/test/fixtures'
import { makeProducts, productPage } from '@/test/products'
import { renderApp } from '@/test/renderApp'
import { variant } from '@/test/variants'

vi.mock('@/features/categories/api/categoryApi')
vi.mock('@/features/catalog/api/productApi')
vi.mock('@/features/product-details/api/productDetailsApi')
vi.mock('@/features/home/api/promotionApi')
vi.mock('@/features/cart/api/cartApi')

const ARABIC_INDIC_DIGITS = /[٠-٩۰-۹]/

async function switchTo(language: Language) {
  await act(() => i18n.changeLanguage(language))
}

describe('localized pages', () => {
  it('renders the homepage in Hebrew, right to left, with catalog content as delivered', async () => {
    await switchTo('he')
    vi.mocked(getPromotions).mockResolvedValue([])
    vi.mocked(getCategories).mockResolvedValue([makeCategory()])
    vi.mocked(getProducts).mockResolvedValue(productPage(makeProducts(1, 1), 0, 1, 8))
    renderApp('/')

    expect(await screen.findByRole('heading', { level: 1, name: 'ברוכים הבאים אל Clothing Store' })).toBeInTheDocument()
    expect(document.documentElement).toHaveAttribute('dir', 'rtl')
    expect(document.documentElement).toHaveAttribute('lang', 'he')
    // The header lists the departments as delivered by the backend.
    const nav = within(screen.getByRole('navigation', { name: 'ראשי' }))
    expect(await nav.findByRole('link', { name: 'Women' })).toHaveAttribute('href', '/categories/women')
    expect(screen.getByRole('link', { name: 'כל הקטגוריות' })).toHaveAttribute('href', '/categories')
    expect(screen.getByRole('heading', { level: 2, name: 'קנייה לפי קטגוריה' })).toBeInTheDocument()
    // Backend catalog content is not translated and is direction-isolated.
    const category = await within(screen.getByRole('main')).findByRole('link', { name: 'Women' })
    expect(category.querySelector('bdi')).toHaveTextContent('Women')
    expect(await screen.findByRole('link', { name: 'Product 1' })).toBeInTheDocument()
    expect(screen.getByText(/50\.00/)).not.toHaveTextContent(ARABIC_INDIC_DIGITS)
  })

  it('renders a category listing in Arabic with the Arabic plural and Western digits', async () => {
    await switchTo('ar')
    vi.mocked(getCategory).mockResolvedValue(makeCategory())
    vi.mocked(getProducts).mockResolvedValue(productPage(makeProducts(1, 20), 0, 25))
    renderApp('/categories/women')

    expect(await screen.findByRole('heading', { level: 1, name: 'Women' })).toBeInTheDocument()
    expect(await screen.findByText('عرض 20 من أصل 25 منتجًا')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'عرض المزيد' })).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'كل الفئات' })).toHaveAttribute('href', '/categories')
    expect(document.documentElement).toHaveAttribute('dir', 'rtl')
    expect(document.documentElement).toHaveAttribute('lang', 'ar')
  })

  it('renders product details in Hebrew with translated options and isolated product names', async () => {
    await switchTo('he')
    vi.mocked(getProductDetails).mockResolvedValue({
      id: 'p-1',
      slug: 'linen-shirt',
      name: 'Linen Shirt',
      description: 'Breathable linen.',
      brand: null,
      images: [],
      price: ils('149.90'),
      salePrice: null,
      category: { slug: 'women', name: 'Women' },
      variants: [variant('v1', 'Navy', 'M'), variant('v2', 'Navy', 'L')],
    })
    renderApp('/products/linen-shirt')

    expect(await screen.findByRole('heading', { level: 1, name: 'Linen Shirt' })).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'חזרה אל Women' })).toHaveAttribute('href', '/categories/women')
    expect(screen.getByRole('group', { name: 'צבע: Navy' })).toBeInTheDocument()
    expect(screen.getByRole('group', { name: 'מידה' })).toBeInTheDocument()
    expect(screen.getByText('נא לבחור מידה')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'הוספה לעגלה' })).toBeInTheDocument()
    expect(screen.getByText('Breathable linen.')).toHaveAttribute('dir', 'auto')
  })
})
