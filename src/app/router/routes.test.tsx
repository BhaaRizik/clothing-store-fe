import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { createMemoryRouter, RouterProvider } from 'react-router'
import { ThemeProvider } from 'styled-components'
import { describe, expect, it, vi } from 'vitest'
import { getCart } from '@/features/cart/api/cartApi'
import { writeCartId } from '@/features/cart/utils/cartIdStorage'
import { getProducts } from '@/features/catalog/api/productApi'
import { getCategories, getCategory } from '@/features/categories/api/categoryApi'
import { getPromotions } from '@/features/home/api/promotionApi'
import { getProductDetails } from '@/features/product-details/api/productDetailsApi'
import { theme } from '@/shared/theme/theme'
import { CART_ID, makeCart, makeCartItem } from '@/test/cart'
import { countH1, ils, makeCategory, notFound } from '@/test/fixtures'
import { footerNav, mainContent, siteHeader } from '@/test/layout'
import { makeProducts, productPage } from '@/test/products'
import { createRoutes } from './routes'

vi.mock('@/features/categories/api/categoryApi')
vi.mock('@/features/catalog/api/productApi')
vi.mock('@/features/product-details/api/productDetailsApi')
vi.mock('@/features/home/api/promotionApi')
vi.mock('@/features/cart/api/cartApi')

/** Renders the real route table (layout, lazy feature routes, not-found). */
function renderApp(url: string) {
  const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  const router = createMemoryRouter(createRoutes(queryClient), { initialEntries: [url] })
  const user = userEvent.setup()
  render(
    <QueryClientProvider client={queryClient}>
      <ThemeProvider theme={theme}>
        <RouterProvider router={router} />
      </ThemeProvider>
    </QueryClientProvider>,
  )
  return { router, user }
}

const productDetails = {
  id: 'p-1',
  slug: 'product-1',
  name: 'Product 1',
  description: 'A product',
  brand: null,
  images: [],
  price: ils('50.00'),
  salePrice: null,
  category: { slug: 'women', name: 'Women' },
  variants: [],
}

describe('app routes', () => {
  it('renders the layout and the homepage at /', async () => {
    vi.mocked(getPromotions).mockResolvedValue([])
    vi.mocked(getCategories).mockResolvedValue([makeCategory()])
    vi.mocked(getProducts).mockResolvedValue(productPage(makeProducts(1, 1), 0, 1, 8))
    renderApp('/')

    expect(await screen.findByRole('heading', { level: 1, name: 'Welcome to Clothing Store' })).toBeInTheDocument()
    const header = siteHeader()
    expect(header.getByRole('link', { name: 'Clothing Store' })).toHaveAttribute('href', '/')
    // The header lists the departments from the API (here: one category) instead of the "Categories" fallback.
    const nav = within(screen.getByRole('navigation', { name: 'Main' }))
    expect(await nav.findByRole('link', { name: 'Women' })).toHaveAttribute('href', '/categories/women')
    expect(header.getByRole('link', { name: 'Cart' })).toHaveAttribute('href', '/cart')
    expect(getCart).not.toHaveBeenCalled()
    const main = mainContent()
    expect(await main.findByRole('link', { name: 'Women' })).toHaveAttribute('href', '/categories/women')
    expect(await main.findByRole('link', { name: 'Product 1' })).toHaveAttribute('href', '/products/product-1')
    expect(main.getByRole('link', { name: 'View all categories' })).toHaveAttribute('href', '/categories')
    expect(countH1()).toBe(1)
  })

  it('renders the category list at /categories', async () => {
    vi.mocked(getCategories).mockResolvedValue([makeCategory()])
    renderApp('/categories')

    expect(await screen.findByRole('heading', { level: 1, name: 'Shop by category' })).toBeInTheDocument()
    expect(await mainContent().findByRole('link', { name: 'Women' })).toHaveAttribute(
      'href',
      '/categories/women',
    )
    const footer = footerNav()
    expect(footer.getByRole('link', { name: 'All categories' })).toHaveAttribute('aria-current', 'page')
    expect(countH1()).toBe(1)
  })

  it('renders the product listing at /categories/:slug', async () => {
    vi.mocked(getCategory).mockResolvedValue(makeCategory())
    vi.mocked(getProducts).mockResolvedValue(productPage(makeProducts(1, 1), 0, 1))
    renderApp('/categories/women')

    expect(await screen.findByRole('heading', { level: 1, name: 'Women' })).toBeInTheDocument()
    expect(await screen.findByRole('link', { name: 'Product 1' })).toHaveAttribute('href', '/products/product-1')
    expect(getCategory).toHaveBeenCalledWith('women', 'en')
    expect(countH1()).toBe(1)
  })

  it('renders the product details at /products/:slug', async () => {
    vi.mocked(getProductDetails).mockResolvedValue(productDetails)
    renderApp('/products/product-1')

    expect(await screen.findByRole('heading', { level: 1, name: 'Product 1' })).toBeInTheDocument()
    expect(getProductDetails).toHaveBeenCalledWith('product-1', 'en')
    expect(countH1()).toBe(1)
  })

  it('renders the cart at /cart with the item count in the header', async () => {
    writeCartId(CART_ID)
    vi.mocked(getCart).mockResolvedValue(makeCart({ items: [makeCartItem()], itemCount: 2 }))
    renderApp('/cart')

    expect(await screen.findByRole('heading', { level: 1, name: 'Your cart' })).toBeInTheDocument()
    expect(await screen.findByRole('heading', { name: 'Linen Shirt' })).toBeInTheDocument()
    const cartLink = screen.getByRole('link', { name: 'Cart, 2 items' })
    expect(cartLink).toHaveAttribute('href', '/cart')
    expect(cartLink).toHaveAttribute('aria-current', 'page')
    expect(countH1()).toBe(1)
  })

  it('renders the empty cart at /cart without requests when there is no cart', async () => {
    renderApp('/cart')

    expect(await screen.findByRole('heading', { name: 'Your cart is empty' })).toBeInTheDocument()
    expect(getCart).not.toHaveBeenCalled()
    expect(countH1()).toBe(1)
  })

  it('navigates categories → listing → details through real links', async () => {
    vi.mocked(getCategories).mockResolvedValue([makeCategory()])
    vi.mocked(getCategory).mockResolvedValue(makeCategory())
    vi.mocked(getProducts).mockResolvedValue(productPage(makeProducts(1, 1), 0, 1))
    vi.mocked(getProductDetails).mockResolvedValue(productDetails)
    const { router, user } = renderApp('/categories')

    await user.click(await within(await screen.findByRole('main')).findByRole('link', { name: 'Women' }))
    await user.click(await screen.findByRole('link', { name: 'Product 1' }))

    expect(await screen.findByRole('link', { name: 'Back to Women' })).toBeInTheDocument()
    expect(router.state.location.pathname).toBe('/products/product-1')
    expect(countH1()).toBe(1)
  })

  it.each([
    ['/categories/unknown', 'Category not found'],
    ['/products/unknown', 'Product not found'],
  ])('renders a single not-found h1 at %s', async (url, title) => {
    vi.mocked(getCategory).mockRejectedValue(notFound('CATEGORY_NOT_FOUND'))
    vi.mocked(getProductDetails).mockRejectedValue(notFound('PRODUCT_NOT_FOUND'))
    renderApp(url)

    expect(await screen.findByRole('heading', { level: 1, name: title })).toBeInTheDocument()
    expect(countH1()).toBe(1)
  })

  it('renders a not-found page for unknown URLs', async () => {
    renderApp('/no-such-page')

    expect(await screen.findByRole('heading', { level: 1, name: 'Page not found' })).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Browse categories' })).toHaveAttribute('href', '/categories')
    expect(countH1()).toBe(1)
  })
})
