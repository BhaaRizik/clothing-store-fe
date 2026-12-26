import { act, screen, waitFor, within } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import type { CategoryResponse } from '@/features/categories'
import { getCategory } from '@/features/categories/api/categoryApi'
import { ApiError } from '@/shared/api/apiError'
import type { PageResponse } from '@/shared/types/page'
import { countH1, deferred, ils, invalidSlug, makeCategory, notFound, serverError } from '@/test/fixtures'
import { makeProducts, productPage } from '@/test/products'
import { renderRoute } from '@/test/renderRoute'
import { getProductFilterOptions, getProducts } from '../api/productApi'
import type { ProductCardResponse, ProductFilterOptions } from '../types/product'
import { CategoryProductsPage } from './CategoryProductsPage'

vi.mock('@/features/categories/api/categoryApi')
vi.mock('../api/productApi')

const renderPage = (slug = 'women', query = '') =>
  renderRoute(<CategoryProductsPage />, { path: '/categories/:slug', url: `/categories/${slug}${query}` })

const NO_OPTIONS: ProductFilterOptions = { sizes: [], colors: [], priceRange: null }

const WOMEN_OPTIONS: ProductFilterOptions = {
  sizes: ['S', 'M', 'L'],
  colors: [
    { code: 'navy', name: 'Navy', hexCode: '#1f2a44' },
    { code: 'black', name: 'Black', hexCode: null },
  ],
  priceRange: { min: ils('39.90'), max: ils('249.00') },
}

const lastProductsRequest = () => vi.mocked(getProducts).mock.lastCall?.[0]

beforeEach(() => {
  vi.mocked(getProductFilterOptions).mockResolvedValue(NO_OPTIONS)
})

describe('CategoryProductsPage', () => {
  it('shows the category header and its product cards', async () => {
    vi.mocked(getCategory).mockResolvedValue(makeCategory())
    vi.mocked(getProducts).mockResolvedValue(productPage(makeProducts(1, 2), 0, 2))
    renderPage()

    expect(await screen.findByRole('heading', { level: 1, name: 'Women' })).toBeInTheDocument()
    expect(await screen.findByRole('link', { name: 'Product 1' })).toHaveAttribute('href', '/products/product-1')
    expect(screen.getByRole('link', { name: 'Product 2' })).toBeInTheDocument()
    expect(screen.getByText('Showing 2 of 2 products')).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Load more' })).not.toBeInTheDocument()
    expect(getCategory).toHaveBeenCalledWith('women', 'en')
    expect(getProducts).toHaveBeenCalledWith({ category: 'women', page: 0, size: 20, sort: 'newest' }, 'en')
  })

  it('uses a heading hierarchy without skipped levels and a single h1', async () => {
    vi.mocked(getCategory).mockResolvedValue(makeCategory())
    vi.mocked(getProducts).mockResolvedValue(productPage(makeProducts(1, 1), 0, 1))
    renderPage()

    await screen.findByRole('link', { name: 'Product 1' })
    expect(countH1()).toBe(1)
    const section = screen.getByRole('region', { name: 'Products' })
    expect(within(section).getByRole('heading', { level: 2, name: 'Products' })).toBeInTheDocument()
    expect(within(section).getByRole('heading', { level: 3, name: 'Product 1' })).toBeInTheDocument()
  })

  it('shows loading states for the category and then for its products', async () => {
    const category = deferred<CategoryResponse>()
    const products = deferred<PageResponse<ProductCardResponse>>()
    vi.mocked(getCategory).mockReturnValue(category.promise)
    vi.mocked(getProducts).mockReturnValue(products.promise)
    renderPage()

    expect(screen.getByRole('status')).toHaveTextContent('Loading category')
    expect(getProducts).not.toHaveBeenCalled()

    await act(async () => category.resolve(makeCategory()))
    expect(await screen.findByRole('heading', { level: 1, name: 'Women' })).toBeInTheDocument()
    expect(screen.getByRole('status')).toHaveTextContent('Loading products')

    await act(async () => products.resolve(productPage(makeProducts(1, 1), 0, 1)))
    expect(await screen.findByRole('link', { name: 'Product 1' })).toBeInTheDocument()
    expect(screen.queryByText('Loading products')).not.toBeInTheDocument()
  })

  it('shows an empty state with a link to other categories, without a count or "Load more"', async () => {
    vi.mocked(getCategory).mockResolvedValue(makeCategory())
    vi.mocked(getProducts).mockResolvedValue(productPage([], 0, 0))
    renderPage()

    expect(await screen.findByRole('heading', { name: 'No products in this category yet' })).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Browse other categories' })).toHaveAttribute('href', '/categories')
    expect(screen.queryByRole('button', { name: 'Load more' })).not.toBeInTheDocument()
    expect(screen.queryByText(/^Showing/)).not.toBeInTheDocument()
    expect(countH1()).toBe(1)
  })

  it('shows a not-found state (as the page h1) for an unknown category slug', async () => {
    vi.mocked(getCategory).mockRejectedValue(notFound('CATEGORY_NOT_FOUND'))
    renderPage('does-not-exist')

    expect(await screen.findByRole('heading', { level: 1, name: 'Category not found' })).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Browse all categories' })).toHaveAttribute('href', '/categories')
    expect(getProducts).not.toHaveBeenCalled()
    expect(countH1()).toBe(1)
  })

  it('shows the not-found state for a malformed category slug the backend rejects with 400', async () => {
    vi.mocked(getCategory).mockRejectedValue(invalidSlug())
    renderPage('Bad_Slug')

    expect(await screen.findByRole('heading', { level: 1, name: 'Category not found' })).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Try again' })).not.toBeInTheDocument()
    expect(getProducts).not.toHaveBeenCalled()
    expect(countH1()).toBe(1)
  })

  it('shows the not-found state when the product list rejects the category filter with 400', async () => {
    vi.mocked(getCategory).mockResolvedValue(makeCategory())
    vi.mocked(getProducts).mockRejectedValue(invalidSlug('category'))
    renderPage()

    expect(await screen.findByRole('heading', { level: 2, name: 'Category not found' })).toBeInTheDocument()
  })

  it('shows an error, not "not found", when the product list rejects another parameter with 400', async () => {
    vi.mocked(getCategory).mockResolvedValue(makeCategory())
    vi.mocked(getProducts).mockRejectedValue(invalidSlug('page'))
    renderPage()

    expect(await screen.findByRole('alert')).toHaveTextContent("We couldn't load the products")
    expect(screen.queryByRole('heading', { name: 'Category not found' })).not.toBeInTheDocument()
  })

  it('shows an error when the category request fails, then recovers on retry', async () => {
    vi.mocked(getCategory).mockRejectedValueOnce(serverError()).mockResolvedValueOnce(makeCategory())
    vi.mocked(getProducts).mockResolvedValue(productPage(makeProducts(1, 1), 0, 1))
    const { user } = renderPage()

    const alert = await screen.findByRole('alert')
    expect(within(alert).getByRole('heading', { level: 1 })).toHaveTextContent("We couldn't load this category")
    expect(getProducts).not.toHaveBeenCalled()

    await user.click(within(alert).getByRole('button', { name: 'Try again' }))

    expect(await screen.findByRole('link', { name: 'Product 1' })).toBeInTheDocument()
    expect(getCategory).toHaveBeenCalledTimes(2)
    expect(getProducts).toHaveBeenCalledTimes(1)
  })

  it('shows an error with retry when products fail to load', async () => {
    vi.mocked(getCategory).mockResolvedValue(makeCategory())
    vi.mocked(getProducts)
      .mockRejectedValueOnce(serverError())
      .mockResolvedValueOnce(productPage(makeProducts(1, 1), 0, 1))
    const { user } = renderPage()

    expect(await screen.findByRole('alert')).toHaveTextContent("We couldn't load the products")
    expect(screen.getByRole('alert')).toHaveTextContent("There's a problem on our side. Please try again later.")
    expect(countH1()).toBe(1)
    await user.click(screen.getByRole('button', { name: 'Try again' }))
    expect(await screen.findByRole('link', { name: 'Product 1' })).toBeInTheDocument()
    expect(getProducts).toHaveBeenCalledTimes(2)
  })

  it('loads the next page with "Load more", focuses the first new card and hides the button on the last page', async () => {
    vi.mocked(getCategory).mockResolvedValue(makeCategory())
    vi.mocked(getProducts)
      .mockResolvedValueOnce(productPage(makeProducts(1, 20), 0, 25))
      .mockResolvedValueOnce(productPage(makeProducts(21, 5), 1, 25))
    const { user } = renderPage()

    expect(await screen.findByText('Showing 20 of 25 products')).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Load more' }))

    const firstNew = await screen.findByRole('link', { name: 'Product 21' })
    await waitFor(() => expect(firstNew).toHaveFocus())
    expect(screen.getByRole('link', { name: 'Product 25' })).toBeInTheDocument()
    expect(screen.getByText('Showing 25 of 25 products')).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Load more' })).not.toBeInTheDocument()
    expect(getProducts).toHaveBeenLastCalledWith({ category: 'women', page: 1, size: 20, sort: 'newest' }, 'en')
  })

  it('keeps the button focusable with aria-disabled while loading and ignores repeated clicks', async () => {
    const nextPage = deferred<PageResponse<ProductCardResponse>>()
    vi.mocked(getCategory).mockResolvedValue(makeCategory())
    vi.mocked(getProducts)
      .mockResolvedValueOnce(productPage(makeProducts(1, 20), 0, 40))
      .mockReturnValueOnce(nextPage.promise)
    const { user } = renderPage()

    await user.click(await screen.findByRole('button', { name: 'Load more' }))
    const loadingButton = screen.getByRole('button', { name: 'Loading…' })
    expect(loadingButton).toHaveAttribute('aria-disabled', 'true')
    expect(loadingButton).toBeEnabled()
    expect(loadingButton).toHaveFocus()

    await user.click(loadingButton)
    await user.click(loadingButton)
    expect(getProducts).toHaveBeenCalledTimes(2)

    await act(async () => nextPage.resolve(productPage(makeProducts(21, 20), 1, 40)))
    await waitFor(() => expect(screen.getByRole('link', { name: 'Product 21' })).toHaveFocus())
  })

  it.each([
    [serverError(), "We couldn't load more products. There's a problem on our side. Please try again later."],
    [
      new ApiError({ status: 0, code: 'NETWORK_ERROR', message: 'Unable to reach the server.' }),
      "We couldn't load more products. We can't reach the server. Check your internet connection and try again.",
    ],
  ])('explains why "Load more" failed (%s) and keeps the retry', async (error, message) => {
    vi.mocked(getCategory).mockResolvedValue(makeCategory())
    vi.mocked(getProducts)
      .mockResolvedValueOnce(productPage(makeProducts(1, 20), 0, 25))
      .mockRejectedValueOnce(error)
      .mockResolvedValueOnce(productPage(makeProducts(21, 5), 1, 25))
    const { user } = renderPage()

    await user.click(await screen.findByRole('button', { name: 'Load more' }))

    expect(await screen.findByRole('alert')).toHaveTextContent(message)
    await user.click(screen.getByRole('button', { name: 'Load more' }))
    expect(await screen.findByRole('link', { name: 'Product 25' })).toBeInTheDocument()
    expect(screen.queryByRole('alert')).not.toBeInTheDocument()
  })

  it('keeps loaded items when "Load more" fails and recovers on the next attempt', async () => {
    vi.mocked(getCategory).mockResolvedValue(makeCategory())
    vi.mocked(getProducts)
      .mockResolvedValueOnce(productPage(makeProducts(1, 20), 0, 25))
      .mockRejectedValueOnce(serverError())
      .mockResolvedValueOnce(productPage(makeProducts(21, 5), 1, 25))
    const { user } = renderPage()

    await user.click(await screen.findByRole('button', { name: 'Load more' }))

    expect(await screen.findByRole('alert')).toHaveTextContent("We couldn't load more products")
    expect(screen.getByRole('link', { name: 'Product 1' })).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Product 20' })).toBeInTheDocument()
    expect(screen.getByText('Showing 20 of 25 products')).toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: 'Load more' }))

    expect(await screen.findByRole('link', { name: 'Product 25' })).toBeInTheDocument()
    expect(screen.queryByRole('alert')).not.toBeInTheDocument()
    expect(screen.getByText('Showing 25 of 25 products')).toBeInTheDocument()
    expect(getProducts).toHaveBeenCalledTimes(3)
  })

  it('keeps the category and products when a background refetch fails', async () => {
    vi.mocked(getCategory).mockResolvedValueOnce(makeCategory()).mockRejectedValue(serverError())
    vi.mocked(getProducts)
      .mockResolvedValueOnce(productPage(makeProducts(1, 2), 0, 2))
      .mockRejectedValue(serverError())
    const { queryClient } = renderPage()
    expect(await screen.findByRole('link', { name: 'Product 1' })).toBeInTheDocument()

    await act(() => queryClient.refetchQueries())

    expect(await screen.findAllByText("We couldn't refresh this page. Showing the last loaded information.")).not.toHaveLength(0)
    expect(getCategory).toHaveBeenCalledTimes(2)
    expect(getProducts).toHaveBeenCalledTimes(2)
    expect(screen.getByRole('heading', { level: 1, name: 'Women' })).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Product 2' })).toBeInTheDocument()
    expect(screen.queryByRole('alert')).not.toBeInTheDocument()
  })
})

describe('CategoryProductsPage discovery (filters and sort)', () => {
  /** The filter panel starts collapsed on small screens (jsdom applies no media query, so the mobile layout). */
  const renderWithFiltersOpen = async (query = '') => {
    const rendered = renderPage('women', query)
    await rendered.user.click(await screen.findByRole('button', { name: /^Filters/ }))
    return rendered
  }

  const setup = (query = '', options = WOMEN_OPTIONS) => {
    vi.mocked(getCategory).mockResolvedValue(makeCategory())
    vi.mocked(getProductFilterOptions).mockResolvedValue(options)
    vi.mocked(getProducts).mockResolvedValue(productPage(makeProducts(1, 2), 0, 2))
    return renderWithFiltersOpen(query)
  }

  it('asks for the filter options of the category and offers its sizes and colors (with their names)', async () => {
    await setup()

    expect(await screen.findByRole('checkbox', { name: 'M' })).not.toBeChecked()
    expect(screen.getByRole('group', { name: 'Size' })).toBeInTheDocument()
    expect(screen.getByRole('group', { name: 'Color' })).toBeInTheDocument()
    expect(screen.getByRole('checkbox', { name: 'Navy' })).toBeInTheDocument()
    expect(screen.getByRole('checkbox', { name: 'Black' })).toBeInTheDocument()
    expect(screen.getByText(/Prices from .*39\.90 to .*249\.00/)).toBeInTheDocument()
    expect(getProductFilterOptions).toHaveBeenCalledWith({ category: 'women' }, 'en')
    // The category is fixed by the page: no category filter or search here.
    expect(screen.queryByRole('combobox', { name: 'Category' })).not.toBeInTheDocument()
  })

  it('hides the size and color filters when the products have none, keeping the price filter', async () => {
    await setup('', NO_OPTIONS)

    expect(await screen.findByRole('link', { name: 'Product 1' })).toBeInTheDocument()
    expect(screen.getByRole('group', { name: 'Price' })).toBeInTheDocument()
    expect(screen.queryByRole('group', { name: 'Size' })).not.toBeInTheDocument()
    expect(screen.queryByRole('group', { name: 'Color' })).not.toBeInTheDocument()
    expect(screen.queryByRole('checkbox')).not.toBeInTheDocument()
  })

  it('applies and clears size and color filters through the URL, starting again at the first page', async () => {
    const { user, router } = await setup()

    await user.click(await screen.findByRole('checkbox', { name: 'M' }))
    await user.click(screen.getByRole('checkbox', { name: 'L' }))
    await user.click(screen.getByRole('checkbox', { name: 'Navy' }))

    await waitFor(() =>
      expect(lastProductsRequest()).toEqual({ category: 'women', sizes: ['M', 'L'], colors: ['navy'], sort: 'newest', page: 0, size: 20 }),
    )
    expect(router.state.location.search).toBe('?sizes=M&sizes=L&colors=navy')
    expect(screen.getByRole('checkbox', { name: 'M' })).toBeChecked()

    await user.click(screen.getByRole('checkbox', { name: 'M' }))
    await waitFor(() => expect(lastProductsRequest()).toMatchObject({ sizes: ['L'], colors: ['navy'], page: 0 }))

    await user.click(screen.getByRole('button', { name: 'Clear all filters' }))
    await waitFor(() => expect(router.state.location.search).toBe(''))
    // The unfiltered list of the first visit is still cached.
    expect(screen.getByRole('checkbox', { name: 'L' })).not.toBeChecked()
    expect(screen.getByRole('checkbox', { name: 'Navy' })).not.toBeChecked()
    expect(screen.getByRole('link', { name: 'Product 1' })).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Clear all filters' })).not.toBeInTheDocument()
  })

  it('restores the filters of a shared link and follows browser back/forward', async () => {
    const { user, router } = await setup('?sizes=S&colors=black&minPrice=50')

    expect(await screen.findByRole('checkbox', { name: 'S' })).toBeChecked()
    expect(screen.getByRole('checkbox', { name: 'Black' })).toBeChecked()
    expect(screen.getByRole('spinbutton', { name: 'Minimum price' })).toHaveValue(50)
    expect(getProducts).toHaveBeenCalledWith(
      { category: 'women', minPrice: '50', sizes: ['S'], colors: ['black'], sort: 'newest', page: 0, size: 20 },
      'en',
    )

    await user.click(screen.getByRole('checkbox', { name: 'S' }))
    await waitFor(() => expect(screen.getByRole('checkbox', { name: 'S' })).not.toBeChecked())

    await act(() => router.navigate(-1))
    expect(screen.getByRole('checkbox', { name: 'S' })).toBeChecked()
    expect(router.state.location.search).toBe('?sizes=S&colors=black&minPrice=50')
  })

  it('keeps a selected value the options no longer list, so it can still be removed', async () => {
    const { user, router } = await setup('?sizes=XXL&colors=olive')

    const size = await screen.findByRole('checkbox', { name: 'XXL' })
    expect(size).toBeChecked()
    expect(screen.getByRole('checkbox', { name: 'olive' })).toBeChecked()

    await user.click(size)
    await waitFor(() => expect(router.state.location.search).toBe('?colors=olive'))
  })

  it('applies a price range with the Apply button or Enter, not on every keystroke', async () => {
    const { user, router } = await setup()
    await screen.findByRole('link', { name: 'Product 1' })
    const calls = vi.mocked(getProducts).mock.calls.length

    await user.type(screen.getByRole('spinbutton', { name: 'Minimum price' }), '50')
    await user.type(screen.getByRole('spinbutton', { name: 'Maximum price' }), '120.5')
    expect(getProducts).toHaveBeenCalledTimes(calls)

    await user.click(screen.getByRole('button', { name: 'Apply price' }))
    await waitFor(() => expect(lastProductsRequest()).toMatchObject({ minPrice: '50', maxPrice: '120.5', page: 0 }))
    expect(router.state.location.search).toBe('?minPrice=50&maxPrice=120.5')

    await user.clear(screen.getByRole('spinbutton', { name: 'Minimum price' }))
    await user.type(screen.getByRole('spinbutton', { name: 'Maximum price' }), '0{Enter}')
    await waitFor(() => expect(router.state.location.search).toBe('?maxPrice=120.50'))
  })

  it('blocks a minimum price above the maximum with an accessible message, without requesting anything', async () => {
    const { user, router } = await setup()
    await screen.findByRole('link', { name: 'Product 1' })
    const calls = vi.mocked(getProducts).mock.calls.length
    const min = screen.getByRole('spinbutton', { name: 'Minimum price' })
    const max = screen.getByRole('spinbutton', { name: 'Maximum price' })

    await user.type(min, '200')
    await user.type(max, '100')
    await user.click(screen.getByRole('button', { name: 'Apply price' }))

    const message = "The minimum price can't be higher than the maximum price."
    expect(screen.getByText(message)).toBeInTheDocument()
    expect(min).toHaveAttribute('aria-invalid', 'true')
    expect(min).toHaveAccessibleDescription(expect.stringContaining(message))
    expect(max).toHaveAccessibleDescription(expect.stringContaining(message))
    expect(min).toHaveFocus()
    expect(getProducts).toHaveBeenCalledTimes(calls)
    expect(router.state.location.search).toBe('')

    await user.clear(min)
    await user.type(min, '80')
    await user.click(screen.getByRole('button', { name: 'Apply price' }))
    await waitFor(() => expect(router.state.location.search).toBe('?minPrice=80&maxPrice=100'))
    expect(screen.queryByText(message)).not.toBeInTheDocument()
  })

  it('sorts by price in both directions, keeping the applied filters', async () => {
    const { user, router } = await setup('?sizes=M&colors=navy&maxPrice=90')
    await screen.findByRole('link', { name: 'Product 1' })
    const sort = screen.getByRole('combobox', { name: 'Sort by' })
    expect(sort).toHaveValue('newest')
    expect(within(sort).getAllByRole('option').map((option) => option.textContent)).toEqual([
      'Newest',
      'Price: low to high',
      'Price: high to low',
    ])

    await user.selectOptions(sort, 'price_asc')
    await waitFor(() =>
      expect(lastProductsRequest()).toEqual({
        category: 'women',
        maxPrice: '90',
        sizes: ['M'],
        colors: ['navy'],
        sort: 'price_asc',
        page: 0,
        size: 20,
      }),
    )

    await user.selectOptions(sort, 'price_desc')
    await waitFor(() => expect(lastProductsRequest()).toMatchObject({ sizes: ['M'], colors: ['navy'], maxPrice: '90', sort: 'price_desc' }))
    expect(router.state.location.search).toBe('?maxPrice=90&sizes=M&colors=navy&sort=price_desc')
    expect(screen.getByRole('checkbox', { name: 'M' })).toBeChecked()
  })

  it('shows a "no matches" state with a Clear filters action when filters leave nothing', async () => {
    vi.mocked(getCategory).mockResolvedValue(makeCategory())
    vi.mocked(getProductFilterOptions).mockResolvedValue(WOMEN_OPTIONS)
    vi.mocked(getProducts).mockImplementation(async (params) =>
      params.sizes ? productPage([], 0, 0) : productPage(makeProducts(1, 2), 0, 2),
    )
    const { user } = await renderWithFiltersOpen('?sizes=L')

    expect(await screen.findByRole('heading', { name: 'No products match these filters' })).toBeInTheDocument()
    expect(screen.queryByText(/^Showing/)).not.toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: 'Clear filters' }))

    expect(await screen.findByRole('link', { name: 'Product 1' })).toBeInTheDocument()
    expect(screen.getByText('Showing 2 of 2 products')).toBeInTheDocument()
  })

  it('ignores invalid filter values of an edited link instead of failing', async () => {
    await setup('?sizes=%20&colors=Not_A_Code&minPrice=-1&maxPrice=abc&sort=cheapest&q=shirt&category=men')

    expect(await screen.findByRole('link', { name: 'Product 1' })).toBeInTheDocument()
    expect(getProducts).toHaveBeenCalledWith({ category: 'women', sort: 'newest', page: 0, size: 20 }, 'en')
    expect(screen.getByRole('combobox', { name: 'Sort by' })).toHaveValue('newest')
  })

  it('puts the filters behind a "Filters" disclosure button on small screens', async () => {
    vi.mocked(getCategory).mockResolvedValue(makeCategory())
    vi.mocked(getProductFilterOptions).mockResolvedValue(WOMEN_OPTIONS)
    vi.mocked(getProducts).mockResolvedValue(productPage(makeProducts(1, 2), 0, 2))
    const { user } = renderPage('women', '?sizes=M&colors=navy')
    await screen.findByRole('link', { name: 'Product 1' })
    const toggle = screen.getByRole('button', { name: 'Filters (2)' })
    expect(toggle).toHaveAttribute('aria-expanded', 'false')
    expect(screen.queryByRole('region', { name: 'Filters' })).not.toBeInTheDocument()

    await user.click(toggle)

    expect(toggle).toHaveAttribute('aria-expanded', 'true')
    expect(toggle).toHaveAttribute('aria-controls', screen.getByRole('region', { name: 'Filters' }).id)
    expect(screen.getByRole('checkbox', { name: 'M' })).toBeChecked()

    await user.click(toggle)
    expect(toggle).toHaveAttribute('aria-expanded', 'false')
  })

  it('keeps listing products when the filter options fail, and retries them', async () => {
    vi.mocked(getCategory).mockResolvedValue(makeCategory())
    vi.mocked(getProducts).mockResolvedValue(productPage(makeProducts(1, 2), 0, 2))
    vi.mocked(getProductFilterOptions).mockRejectedValueOnce(serverError()).mockResolvedValueOnce(WOMEN_OPTIONS)
    const { user } = await renderWithFiltersOpen()

    expect(await screen.findByText("Some filters couldn't be loaded.")).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Product 1' })).toBeInTheDocument()
    expect(screen.queryByRole('alert')).not.toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: 'Try again' }))

    expect(await screen.findByRole('checkbox', { name: 'Navy' })).toBeInTheDocument()
    expect(screen.queryByText("Some filters couldn't be loaded.")).not.toBeInTheDocument()
  })
})
