import { screen, waitFor, within } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { getCategories } from '@/features/categories/api/categoryApi'
import { countH1, makeCategory, notFound } from '@/test/fixtures'
import { makeProducts, productPage } from '@/test/products'
import { renderRoute } from '@/test/renderRoute'
import { getProductFilterOptions, getProducts } from '../api/productApi'
import { ProductSearchPage } from './ProductSearchPage'

vi.mock('@/features/categories/api/categoryApi')
vi.mock('../api/productApi')

const renderPage = (query = '') => renderRoute(<ProductSearchPage />, { path: '/products', url: `/products${query}` })

const openFilters = async (user: ReturnType<typeof renderPage>['user']) =>
  user.click(await screen.findByRole('button', { name: /^Filters/ }))

const lastProductsRequest = () => vi.mocked(getProducts).mock.lastCall?.[0]

beforeEach(() => {
  vi.mocked(getProductFilterOptions).mockResolvedValue({ sizes: [], colors: [], priceRange: null })
  vi.mocked(getCategories).mockResolvedValue([
    makeCategory(),
    makeCategory({ id: 'cat-2', slug: 'men', name: 'Men', displayOrder: 2 }),
  ])
})

describe('ProductSearchPage', () => {
  it('lists the products matching the search, with the search in the title', async () => {
    vi.mocked(getProducts).mockResolvedValue(productPage(makeProducts(1, 3), 0, 3))
    renderPage('?q=linen')

    expect(await screen.findByRole('heading', { level: 1, name: 'Results for “linen”' })).toBeInTheDocument()
    expect(await screen.findByRole('link', { name: 'Product 1' })).toBeInTheDocument()
    expect(screen.getByText('Showing 3 of 3 products')).toBeInTheDocument()
    expect(getProducts).toHaveBeenCalledWith({ q: 'linen', sort: 'newest', page: 0, size: 20 }, 'en')
    expect(getProductFilterOptions).toHaveBeenCalledWith({ q: 'linen' }, 'en')
    await waitFor(() => expect(document.title).toBe('Results for “linen” | Clothing Store'))
    expect(countH1()).toBe(1)
  })

  it('isolates a right-to-left search term in the title', async () => {
    vi.mocked(getProducts).mockResolvedValue(productPage(makeProducts(1, 1), 0, 1))
    renderPage('?q=%D7%97%D7%95%D7%9C%D7%A6%D7%94')

    const title = await screen.findByRole('heading', { level: 1 })
    expect(within(title).getByText('חולצה').tagName).toBe('BDI')
  })

  it('lists every product without a search', async () => {
    vi.mocked(getProducts).mockResolvedValue(productPage(makeProducts(1, 2), 0, 2))
    renderPage()

    expect(await screen.findByRole('heading', { level: 1, name: 'All products' })).toBeInTheDocument()
    expect(await screen.findByRole('link', { name: 'Product 2' })).toBeInTheDocument()
    expect(getProducts).toHaveBeenCalledWith({ sort: 'newest', page: 0, size: 20 }, 'en')
  })

  it('shows a helpful empty state for a search without results, with Clear search and Browse categories', async () => {
    vi.mocked(getProducts).mockImplementation(async (params) =>
      params.q ? productPage([], 0, 0) : productPage(makeProducts(1, 2), 0, 2),
    )
    const { user, router } = renderPage('?q=zzzz&sort=price_asc')

    const empty = await screen.findByRole('status', { name: 'No results for “zzzz”' })
    expect(within(empty).getByText(/Check the spelling/)).toBeInTheDocument()
    expect(within(empty).getByRole('link', { name: 'Browse categories' })).toHaveAttribute('href', '/categories')
    expect(within(empty).queryByRole('button', { name: 'Clear filters' })).not.toBeInTheDocument()

    await user.click(within(empty).getByRole('button', { name: 'Clear search' }))

    expect(await screen.findByRole('link', { name: 'Product 1' })).toBeInTheDocument()
    expect(router.state.location.search).toBe('?sort=price_asc')
    expect(screen.getByRole('heading', { level: 1, name: 'All products' })).toBeInTheDocument()
  })

  it('offers Clear filters next to Clear search when filters also narrow an empty search', async () => {
    vi.mocked(getProducts).mockResolvedValue(productPage([], 0, 0))
    const { user, router } = renderPage('?q=shirt&sizes=M')

    const empty = await screen.findByRole('status', { name: 'No results for “shirt”' })
    await user.click(within(empty).getByRole('button', { name: 'Clear filters' }))

    await waitFor(() => expect(router.state.location.search).toBe('?q=shirt'))
  })

  it('filters by category with a select of the store categories, keeping the search', async () => {
    vi.mocked(getProducts).mockResolvedValue(productPage(makeProducts(1, 2), 0, 2))
    const { user, router } = renderPage('?q=shirt')
    await openFilters(user)

    const category = await screen.findByRole('combobox', { name: 'Category' })
    await waitFor(() => expect(within(category).getAllByRole('option')).toHaveLength(3))
    expect(category).toHaveValue('')

    await user.selectOptions(category, 'men')

    await waitFor(() => expect(lastProductsRequest()).toEqual({ category: 'men', q: 'shirt', sort: 'newest', page: 0, size: 20 }))
    expect(getProductFilterOptions).toHaveBeenLastCalledWith({ category: 'men', q: 'shirt' }, 'en')
    expect(router.state.location.search).toBe('?q=shirt&category=men')
  })

  it('"Clear all filters" removes the category and other filters but keeps the search and the sort', async () => {
    vi.mocked(getProducts).mockResolvedValue(productPage(makeProducts(1, 2), 0, 2))
    const { user, router } = renderPage('?q=shirt&category=men&minPrice=10&sizes=M&sort=price_desc')
    await openFilters(user)

    await user.click(await screen.findByRole('button', { name: 'Clear all filters' }))

    await waitFor(() => expect(router.state.location.search).toBe('?q=shirt&sort=price_desc'))
    expect(lastProductsRequest()).toEqual({ q: 'shirt', sort: 'price_desc', page: 0, size: 20 })
    expect(screen.getByRole('spinbutton', { name: 'Minimum price' })).toHaveValue(null)
  })

  it('drops invalid values of an edited link instead of failing', async () => {
    vi.mocked(getProducts).mockResolvedValue(productPage(makeProducts(1, 1), 0, 1))
    renderPage(`?q=${'x'.repeat(101)}&category=Bad_Slug&minPrice=abc&maxPrice=-3&sizes=&colors=RED&sort=name`)

    expect(await screen.findByRole('heading', { level: 1, name: 'All products' })).toBeInTheDocument()
    expect(getProducts).toHaveBeenCalledWith({ sort: 'newest', page: 0, size: 20 }, 'en')
  })

  it('explains an unknown category and offers the products of every category', async () => {
    vi.mocked(getProducts).mockImplementation(async (params) => {
      if (params.category) throw notFound('CATEGORY_NOT_FOUND')
      return productPage(makeProducts(1, 1), 0, 1)
    })
    const { user, router } = renderPage('?category=gone&q=shirt')

    expect(await screen.findByRole('heading', { level: 2, name: 'Category not found' })).toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: 'Show products from all categories' }))

    expect(await screen.findByRole('link', { name: 'Product 1' })).toBeInTheDocument()
    expect(router.state.location.search).toBe('?q=shirt')
  })
})
