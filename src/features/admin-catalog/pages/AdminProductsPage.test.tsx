import { screen, waitFor, within } from '@testing-library/react'
import { afterEach, describe, expect, it } from 'vitest'
import { adminSessionStore } from '@/features/admin'
import { ADMIN_TOKEN, adminProfile, signInAdmin } from '@/test/admin'
import { makeAdminCategory, makeAdminProductPage, makeAdminProductSummary, menCategory, PRODUCT_ID } from '@/test/adminCatalog'
import { installFakeBackend, ok, problem, type Handler } from '@/test/fakeBackend'
import { countH1 } from '@/test/fixtures'
import { renderApp } from '@/test/renderApp'

const LIST = 'GET /admin/products'

const currentUrl = (router: ReturnType<typeof renderApp>['router']) =>
  `${router.state.location.pathname}${router.state.location.search}`

function setup(list: Handler, url = '/admin/products') {
  signInAdmin()
  const backend = installFakeBackend({
    'GET /admin/me': () => ok(adminProfile),
    'GET /admin/categories': () => ok([makeAdminCategory(), menCategory()]),
    [LIST]: list,
  })
  return { backend, ...renderApp(url) }
}

describe('AdminProductsPage', () => {
  afterEach(() => adminSessionStore.clear())

  it('lists products with category, prices, variant and stock totals and status, in the UI language', async () => {
    const { backend } = setup(() =>
      ok(makeAdminProductPage([makeAdminProductSummary(), makeAdminProductSummary({ id: 'prod-2', name: 'Wool Coat', active: false, featured: false, salePrice: null })])),
    )

    // The first test of the file also loads the lazy admin routes, which can take longer than findBy's default under load.
    const table = await screen.findByRole('table', { name: 'Products' }, { timeout: 5000 })
    expect(screen.getByRole('heading', { level: 1, name: 'Products' })).toBeInTheDocument()
    expect(countH1()).toBe(1)
    expect(within(table).getAllByRole('columnheader').map((cell) => cell.textContent)).toEqual([
      'Name',
      'Category',
      'Price',
      'Variants',
      'Stock',
      'Status',
    ])
    const [first, second] = within(table).getAllByRole('row').slice(1)
    expect(within(first!).getByRole('link', { name: 'Linen Shirt' })).toHaveAttribute('href', `/admin/products/${PRODUCT_ID}`)
    expect(first).toHaveTextContent('Featured')
    expect(first).toHaveTextContent('Women')
    expect(first).toHaveTextContent('₪119.90')
    expect(first).toHaveTextContent('₪149.90')
    expect(first).toHaveTextContent('Active')
    expect(first).toHaveTextContent('7')
    expect(second).toHaveTextContent('Inactive')
    expect(screen.getByText('Products found: 2')).toBeInTheDocument()

    const [request] = backend.requestsTo(LIST)
    expect(request?.params).toEqual({ page: 0, size: 20 })
    expect(request?.authorization).toBe(`Bearer ${ADMIN_TOKEN}`)
    expect(request?.acceptLanguage).toBe('en')
  })

  it('applies search, category and status filters through the URL', async () => {
    const { backend, router, user } = setup(() => ok(makeAdminProductPage([makeAdminProductSummary()])))
    await screen.findByRole('table', { name: 'Products' })
    const search = screen.getByRole('search', { name: 'Filters' })

    await user.type(within(search).getByRole('searchbox', { name: 'Search' }), ' linen ')
    await user.selectOptions(within(search).getByRole('combobox', { name: 'Category' }), 'Men (inactive)')
    await user.selectOptions(within(search).getByRole('combobox', { name: 'Status' }), 'Inactive')
    await user.click(within(search).getByRole('button', { name: 'Apply filters' }))

    await waitFor(() => expect(currentUrl(router)).toBe('/admin/products?q=linen&categoryId=cat-2&active=false'))
    await waitFor(() =>
      expect(backend.requestsTo(LIST).at(-1)?.params).toEqual({ page: 0, size: 20, q: 'linen', categoryId: 'cat-2', active: false }),
    )
    expect(within(screen.getByRole('search', { name: 'Filters' })).getByRole('searchbox', { name: 'Search' })).toHaveValue('linen')
  })

  it('reads the page and filters from the URL and links to the other pages', async () => {
    const { backend } = setup(
      () => ok(makeAdminProductPage([makeAdminProductSummary()], { page: 1, totalItems: 45, totalPages: 3 })),
      '/admin/products?active=true&page=2',
    )

    const pages = await screen.findByRole('navigation', { name: 'Pages' })
    expect(pages).toHaveTextContent('Page 2 of 3')
    expect(within(pages).getByRole('link', { name: 'Previous page' })).toHaveAttribute('href', '/admin/products?active=true')
    expect(within(pages).getByRole('link', { name: 'Next page' })).toHaveAttribute('href', '/admin/products?active=true&page=3')
    expect(backend.requestsTo(LIST)[0]?.params).toEqual({ page: 1, size: 20, active: true })
  })

  it('offers "New product" when there are no products yet', async () => {
    setup(() => ok(makeAdminProductPage([])))

    expect(await screen.findByRole('heading', { name: 'No products yet' })).toBeInTheDocument()
    for (const link of screen.getAllByRole('link', { name: 'New product' })) expect(link).toHaveAttribute('href', '/admin/products/new')
  })

  it('offers to clear the filters when nothing matches', async () => {
    setup(() => ok(makeAdminProductPage([])), '/admin/products?q=zzz')

    expect(await screen.findByRole('heading', { name: 'No products match these filters' })).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Clear filters' })).toHaveAttribute('href', '/admin/products')
  })

  it('shows an error with retry when the products cannot be loaded', async () => {
    let calls = 0
    const { user } = setup(() => (++calls === 1 ? problem(500, 'INTERNAL_ERROR') : ok(makeAdminProductPage([makeAdminProductSummary()]))))

    const alert = await screen.findByRole('alert')
    expect(alert).toHaveTextContent("We couldn't load the products")
    await user.click(within(alert).getByRole('button', { name: 'Try again' }))

    expect(await screen.findByRole('link', { name: 'Linen Shirt' })).toBeInTheDocument()
  })
})
