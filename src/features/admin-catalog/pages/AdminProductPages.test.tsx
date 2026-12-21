import { screen, waitFor, within } from '@testing-library/react'
import { afterEach, describe, expect, it } from 'vitest'
import { adminSessionStore } from '@/features/admin'
import { ADMIN_TOKEN, adminProfile, signInAdmin } from '@/test/admin'
import {
  makeAdminCategory,
  makeAdminProductDetails,
  makeAdminProductPage,
  makeAdminProductSummary,
  makeAdminVariant,
  menCategory,
  PRODUCT_ID,
} from '@/test/adminCatalog'
import { installFakeBackend, ok, problem, type Handler } from '@/test/fakeBackend'
import { countH1 } from '@/test/fixtures'
import { renderApp } from '@/test/renderApp'
import type { AdminProductDetails } from '../types/adminCatalog'

const PRODUCT_PATH = `/admin/products/${PRODUCT_ID}`
const DETAIL = `GET ${PRODUCT_PATH}`
const UPDATE = `PUT ${PRODUCT_PATH}`
const STATUS = `PATCH ${PRODUCT_PATH}/status`
const CREATE = 'POST /admin/products'

function setup(routes: Record<string, Handler>, url: string) {
  signInAdmin()
  const backend = installFakeBackend({
    'GET /admin/me': () => ok(adminProfile),
    'GET /admin/categories': () => ok([makeAdminCategory(), menCategory()]),
    'GET /admin/products': () => ok({ items: [], page: 0, size: 20, totalItems: 0, totalPages: 0 }),
    ...routes,
  })
  return { backend, ...renderApp(url) }
}

/** A backend keeping the product in memory, so writes show up in the next read. */
function productStore(initial: AdminProductDetails) {
  let product = initial
  return {
    get: () => ok(product),
    set: (overrides: Partial<AdminProductDetails>) => {
      product = { ...product, ...overrides, updatedAt: new Date().toISOString() }
    },
  }
}

const textbox = (name: string) => screen.getByRole('textbox', { name })

async function fillNewProduct(user: ReturnType<typeof renderApp>['user']) {
  await user.type(textbox('Slug'), 'wool-coat')
  await user.selectOptions(screen.getByRole('combobox', { name: 'Category' }), 'Women')
  await user.type(textbox('Name (Hebrew)'), 'מעיל צמר')
  await user.type(textbox('Name (English)'), 'Wool Coat')
  await user.type(textbox('Name (Arabic)'), 'معطف صوف')
  await user.type(textbox('Price'), '129.90')
}

describe('admin product pages', () => {
  afterEach(() => adminSessionStore.clear())

  describe('create', () => {
    it('validates prices and required fields before sending anything', async () => {
      const { backend, user } = setup({}, '/admin/products/new')
      // The first test of the file also loads the lazy admin routes, which can take longer than findBy's default under load.
      expect(await screen.findByRole('heading', { level: 1, name: 'New product' }, { timeout: 5000 })).toBeInTheDocument()
      await screen.findByRole('combobox', { name: 'Category' })

      await user.type(textbox('Price'), '12.345')
      await user.type(textbox('Sale price'), '0')
      await user.click(screen.getByRole('button', { name: 'Create product' }))

      expect(textbox('Price')).toHaveAccessibleDescription('Enter a price above 0 with at most 2 decimals (e.g. 129.90).')
      expect(textbox('Sale price')).toHaveAccessibleDescription(expect.stringContaining('Enter a price above 0'))
      expect(screen.getByRole('combobox', { name: 'Category' })).toHaveAccessibleDescription('Choose a category.')
      expect(textbox('Name (English)')).toHaveAttribute('aria-invalid', 'true')
      expect(backend.requestsTo(CREATE)).toHaveLength(0)
    })

    it('requires the sale price to be lower than the price', async () => {
      const { backend, user } = setup({}, '/admin/products/new')
      await screen.findByRole('combobox', { name: 'Category' })
      await fillNewProduct(user)

      await user.type(textbox('Sale price'), '129.90')
      await user.click(screen.getByRole('button', { name: 'Create product' }))

      expect(textbox('Sale price')).toHaveAccessibleDescription(expect.stringContaining('The sale price must be lower than the price.'))
      expect(backend.requestsTo(CREATE)).toHaveLength(0)
    })

    it('creates an inactive product with prices as plain numbers and opens it', async () => {
      const created = makeAdminProductDetails({ variants: [] })
      const { backend, router, user } = setup(
        { [CREATE]: () => ({ status: 201, body: created }), [DETAIL]: () => ok(created) },
        '/admin/products/new',
      )
      await screen.findByRole('combobox', { name: 'Category' })
      await fillNewProduct(user)
      await user.type(textbox('Sale price'), '99.5')
      await user.type(textbox('Brand'), ' Northwind ')
      await user.click(screen.getByRole('checkbox', { name: 'Feature this product on the homepage' }))
      await user.click(screen.getByRole('button', { name: 'Create product' }))

      expect(await screen.findByText('Product created. It stays inactive until you add an active variant and activate it.')).toBeInTheDocument()
      expect(router.state.location.pathname).toBe(PRODUCT_PATH)
      expect(screen.getByRole('heading', { level: 1, name: 'Linen Shirt' })).toBeInTheDocument()
      const [request] = backend.requestsTo(CREATE)
      expect(request?.authorization).toBe(`Bearer ${ADMIN_TOKEN}`)
      expect(request?.body).toEqual({
        slug: 'wool-coat',
        name: { he: 'מעיל צמר', en: 'Wool Coat', ar: 'معطف صوف' },
        description: {},
        categoryId: 'cat-1',
        brand: 'Northwind',
        images: [],
        basePrice: 129.9,
        salePrice: 99.5,
        featured: true,
      })
    })

    it('shows a taken slug on the slug field (409 PRODUCT_SLUG_EXISTS)', async () => {
      const { user } = setup({ [CREATE]: () => problem(409, 'PRODUCT_SLUG_EXISTS') }, '/admin/products/new')
      await screen.findByRole('combobox', { name: 'Category' })
      await fillNewProduct(user)
      await user.click(screen.getByRole('button', { name: 'Create product' }))

      await waitFor(() => expect(textbox('Slug')).toHaveAccessibleDescription(expect.stringContaining('This slug is already used.')))
      expect(textbox('Slug')).toHaveFocus()
    })

    it('shows a general message, keeping the values, when the save fails for another reason', async () => {
      const { user } = setup({ [CREATE]: () => problem(503, 'SERVICE_UNAVAILABLE') }, '/admin/products/new')
      await screen.findByRole('combobox', { name: 'Category' })
      await fillNewProduct(user)
      await user.click(screen.getByRole('button', { name: 'Create product' }))

      expect(await screen.findByRole('alert')).toHaveTextContent("The changes weren't saved.")
      expect(textbox('Name (English)')).toHaveValue('Wool Coat')
    })
  })

  describe('edit', () => {
    it('shows the product with its values in every language and saves changes without the slug', async () => {
      const store = productStore(makeAdminProductDetails())
      const { backend, user } = setup(
        {
          [DETAIL]: store.get,
          [UPDATE]: ({ request }) => {
            store.set({ name: { he: 'חולצת פשתן', en: 'Linen Shirt Classic', ar: 'قميص كتان' } })
            return ok(request.body)
          },
        },
        PRODUCT_PATH,
      )

      expect(await screen.findByRole('heading', { level: 1, name: 'Linen Shirt' })).toBeInTheDocument()
      expect(countH1()).toBe(1)
      expect(await screen.findByRole('combobox', { name: 'Category' })).toHaveValue('cat-1')
      expect(textbox('Slug')).toHaveAttribute('readonly')
      expect(textbox('Name (Hebrew)')).toHaveValue('חולצת פשתן')
      expect(textbox('Price')).toHaveValue('149.90')
      expect(textbox('Sale price')).toHaveValue('119.90')

      await user.clear(textbox('Name (English)'))
      await user.type(textbox('Name (English)'), 'Linen Shirt Classic')
      await user.clear(textbox('Sale price'))
      await user.click(screen.getByRole('button', { name: 'Save changes' }))

      expect(await screen.findByText('Changes saved.')).toBeInTheDocument()
      expect(screen.getByRole('heading', { level: 1, name: 'Linen Shirt Classic' })).toBeInTheDocument()
      expect(screen.getByRole('heading', { level: 2, name: 'Details' })).toHaveFocus()
      expect(backend.requestsTo(UPDATE)[0]?.body).toEqual({
        name: { he: 'חולצת פשתן', en: 'Linen Shirt Classic', ar: 'قميص كتان' },
        description: { en: 'Breathable linen.' },
        categoryId: 'cat-1',
        brand: 'Northwind',
        images: [{ url: '/images/catalog/linen-shirt.svg', alt: { en: 'Linen shirt, front' }, color: null }],
        basePrice: 149.9,
        salePrice: null,
        featured: false,
      })
    })

    it('explains on the category field when an active product cannot move into an inactive category (409 PRODUCT_NOT_ACTIVATABLE)', async () => {
      const { user } = setup(
        { [DETAIL]: () => ok(makeAdminProductDetails({ active: true })), [UPDATE]: () => problem(409, 'PRODUCT_NOT_ACTIVATABLE') },
        PRODUCT_PATH,
      )
      const category = await screen.findByRole('combobox', { name: 'Category' })
      await user.selectOptions(category, 'Men (inactive)')
      await user.click(screen.getByRole('button', { name: 'Save changes' }))

      await waitFor(() =>
        expect(category).toHaveAccessibleDescription(
          "An active product can't be moved into an inactive category. Choose an active category, or deactivate the product first.",
        ),
      )
      expect(category).toHaveFocus()
    })

    it('activates a product', async () => {
      const store = productStore(makeAdminProductDetails())
      const { backend, user } = setup(
        {
          [DETAIL]: store.get,
          [STATUS]: () => {
            store.set({ active: true })
            return ok({})
          },
        },
        PRODUCT_PATH,
      )
      const status = await screen.findByRole('region', { name: 'Status' })
      expect(status).toHaveTextContent('Inactive')

      await user.click(within(status).getByRole('button', { name: 'Activate product' }))

      expect(await within(status).findByText('The product is now active and shown in the store.')).toBeInTheDocument()
      expect(within(status).getByRole('button', { name: 'Deactivate product' })).toBeInTheDocument()
      expect(backend.requestsTo(STATUS)[0]?.body).toEqual({ active: true })
    })

    it('explains what is missing before activation and when the backend refuses it (409 PRODUCT_NOT_ACTIVATABLE)', async () => {
      const { user } = setup(
        {
          [DETAIL]: () => ok(makeAdminProductDetails({ categoryId: 'cat-2', variants: [makeAdminVariant({ active: false })] })),
          [STATUS]: () => problem(409, 'PRODUCT_NOT_ACTIVATABLE'),
        },
        PRODUCT_PATH,
      )
      const status = await screen.findByRole('region', { name: 'Status' })
      expect(status).toHaveTextContent('Add at least one active variant before activating.')
      expect(await within(status).findByText('Its category is inactive. Activate the category first.')).toBeInTheDocument()

      await user.click(within(status).getByRole('button', { name: 'Activate product' }))

      expect(await within(status).findByRole('alert')).toHaveTextContent(
        "This product can't be activated yet: its category must be active and it needs at least one active variant.",
      )
    })

    it('shows "product not found" with a way back to the list', async () => {
      setup({ [DETAIL]: () => problem(404, 'PRODUCT_NOT_FOUND') }, PRODUCT_PATH)

      expect(await screen.findByRole('heading', { level: 1, name: 'Product not found' })).toBeInTheDocument()
      for (const link of screen.getAllByRole('link', { name: 'Back to products' })) expect(link).toHaveAttribute('href', '/admin/products')
    })

    it('goes back to the list view it was opened from', async () => {
      const { router, user } = setup(
        {
          'GET /admin/products': () =>
            ok(makeAdminProductPage([makeAdminProductSummary({ active: false, featured: false })])),
          [DETAIL]: () => ok(makeAdminProductDetails()),
        },
        '/admin/products?q=linen',
      )

      await user.click(await screen.findByRole('link', { name: 'Linen Shirt' }))
      expect(await screen.findByRole('heading', { level: 1, name: 'Linen Shirt' })).toBeInTheDocument()
      await user.click(screen.getByRole('link', { name: 'Back to products' }))

      await waitFor(() => expect(`${router.state.location.pathname}${router.state.location.search}`).toBe('/admin/products?q=linen'))
    })
  })
})

