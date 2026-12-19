import { screen, waitFor } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { getCategories } from '@/features/categories/api/categoryApi'
import { makeProducts, productPage } from '@/test/products'
import { renderApp } from '@/test/renderApp'
import { getProductFilterOptions, getProducts } from '../api/productApi'

vi.mock('@/features/categories/api/categoryApi')
vi.mock('../api/productApi')

beforeEach(() => {
  vi.mocked(getCategories).mockResolvedValue([])
  vi.mocked(getProducts).mockResolvedValue(productPage(makeProducts(1, 1), 0, 1))
  vi.mocked(getProductFilterOptions).mockResolvedValue({ sizes: [], colors: [], priceRange: null })
})

describe('header product search', () => {
  it('is a labelled search landmark that opens /products?q=… on Enter', async () => {
    const { user, router } = renderApp('/categories')
    const search = await screen.findByRole('searchbox', { name: 'Search products' })
    expect(screen.getByRole('search')).toContainElement(search)

    await user.type(search, '  linen shirt {Enter}')

    await waitFor(() => expect(router.state.location.pathname).toBe('/products'))
    expect(router.state.location.search).toBe('?q=linen+shirt')
    expect(await screen.findByRole('heading', { level: 1, name: 'Results for “linen shirt”' })).toBeInTheDocument()
    expect(getProducts).toHaveBeenCalledWith({ q: 'linen shirt', sort: 'newest', page: 0, size: 20 }, 'en')
  })

  it('searches with the button too, starting a new search without the previous filters', async () => {
    const { user, router } = renderApp('/products?q=dress&sizes=M&sort=price_asc')
    const search = await screen.findByRole('searchbox', { name: 'Search products' })
    expect(search).toHaveValue('dress')

    await user.clear(search)
    await user.type(search, '.*(')
    await user.click(screen.getByRole('button', { name: 'Search' }))

    await waitFor(() => expect(router.state.location.search).toBe('?q=.*%28'))
    expect(getProducts).toHaveBeenLastCalledWith({ q: '.*(', sort: 'newest', page: 0, size: 20 }, 'en')
  })

  it('opens every product for an empty search, and follows the URL when leaving the search page', async () => {
    const { user, router } = renderApp('/products?q=dress')
    const search = await screen.findByRole('searchbox', { name: 'Search products' })

    await user.clear(search)
    await user.keyboard('{Enter}')
    await waitFor(() => expect(router.state.location.search).toBe(''))
    expect(router.state.location.pathname).toBe('/products')

    await user.click(screen.getByRole('link', { name: 'Categories' }))
    await waitFor(() => expect(router.state.location.pathname).toBe('/categories'))
    expect(search).toHaveValue('')
  })
})
