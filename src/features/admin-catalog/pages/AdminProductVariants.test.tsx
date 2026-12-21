import { screen, waitFor, within } from '@testing-library/react'
import { afterEach, describe, expect, it } from 'vitest'
import { adminSessionStore } from '@/features/admin'
import { adminProfile, signInAdmin } from '@/test/admin'
import { makeAdminCategory, makeAdminProductDetails, makeAdminVariant, PRODUCT_ID } from '@/test/adminCatalog'
import { installFakeBackend, ok, problem, type Handler } from '@/test/fakeBackend'
import { renderApp } from '@/test/renderApp'
import type { AdminProductDetails } from '../types/adminCatalog'

const PRODUCT_PATH = `/admin/products/${PRODUCT_ID}`
const DETAIL = `GET ${PRODUCT_PATH}`
const UPDATE = `PUT ${PRODUCT_PATH}`
const ADD_VARIANT = `POST ${PRODUCT_PATH}/variants`
const VARIANT = `${PRODUCT_PATH}/variants/var-1`

function setup(routes: Record<string, Handler>, product: AdminProductDetails = makeAdminProductDetails()) {
  signInAdmin()
  let current = product
  const store = {
    set: (overrides: Partial<AdminProductDetails>) => {
      current = { ...current, ...overrides }
    },
  }
  const backend = installFakeBackend({
    'GET /admin/me': () => ok(adminProfile),
    'GET /admin/categories': () => ok([makeAdminCategory()]),
    [DETAIL]: () => ok(current),
    ...routes,
  })
  return { backend, store, ...renderApp(PRODUCT_PATH) }
}

const textbox = (name: string) => screen.getByRole('textbox', { name })

const whiteS = makeAdminVariant({
  id: 'var-2',
  sku: 'LS-WHITE-S',
  size: 'S',
  color: { code: 'white', name: { he: 'לבן', en: 'White', ar: 'أبيض' }, hexCode: 'url(evil)' },
  stockQuantity: 0,
  active: false,
  displayOrder: 2,
})

describe('product images', () => {
  afterEach(() => adminSessionStore.clear())

  it('shows each image with a preview, and saves added, tied and removed images in order', async () => {
    let saved: unknown = null
    const { backend, user } = setup({
      [UPDATE]: ({ request }) => {
        saved = request.body
        return ok({})
      },
    })
    // The first test of the file also loads the lazy admin routes, which can take longer than findBy's default under load.
    const images = await screen.findByRole('group', { name: 'Images' }, { timeout: 5000 })
    expect(within(images).getByRole('img', { name: 'Linen shirt, front' })).toHaveAttribute('src', '/images/catalog/linen-shirt.svg')
    expect(within(images).getByRole('heading', { name: 'Image 1 of 1 (main image)' })).toBeInTheDocument()

    await user.click(within(images).getByRole('button', { name: 'Add image' }))
    expect(within(images).getByRole('textbox', { name: 'Image 2 URL' })).toHaveFocus()
    await user.type(within(images).getByRole('textbox', { name: 'Image 2 URL' }), 'http://cdn.example.com/back.jpg')
    await user.click(screen.getByRole('button', { name: 'Save changes' }))

    expect(within(images).getByRole('textbox', { name: 'Image 2 URL' })).toHaveAccessibleDescription(
      expect.stringContaining('Enter an https:// address or a path starting with /images/.'),
    )
    expect(within(images).getByRole('img', { name: 'No preview: enter a valid image URL' })).toBeInTheDocument()
    expect(backend.requestsTo(UPDATE)).toHaveLength(0)

    await user.clear(within(images).getByRole('textbox', { name: 'Image 2 URL' }))
    await user.type(within(images).getByRole('textbox', { name: 'Image 2 URL' }), 'https://cdn.example.com/back.jpg')
    await user.selectOptions(within(images).getByRole('combobox', { name: 'Image 2 color' }), 'Navy')
    await user.type(within(images).getByRole('textbox', { name: 'Image 2 alt text (English)' }), 'Back view')
    await user.click(within(images).getByRole('button', { name: 'Move image 2 up' }))
    await user.click(screen.getByRole('button', { name: 'Save changes' }))

    await waitFor(() => expect(saved).not.toBeNull())
    expect((saved as { images: unknown }).images).toEqual([
      { url: 'https://cdn.example.com/back.jpg', alt: { en: 'Back view' }, color: 'navy' },
      { url: '/images/catalog/linen-shirt.svg', alt: { en: 'Linen shirt, front' }, color: null },
    ])
  })

  it('removes an image and moves focus to "Add image"', async () => {
    let saved: unknown = null
    const { user } = setup({
      [UPDATE]: ({ request }) => {
        saved = request.body
        return ok({})
      },
    })
    const images = await screen.findByRole('group', { name: 'Images' })

    await user.click(within(images).getByRole('button', { name: 'Remove image 1' }))

    expect(within(images).getByRole('button', { name: 'Add image' })).toHaveFocus()
    expect(images).toHaveTextContent('No images yet.')
    await user.click(screen.getByRole('button', { name: 'Save changes' }))
    await waitFor(() => expect((saved as { images: unknown } | null)?.images).toEqual([]))
  })
})

describe('product variants', () => {
  afterEach(() => adminSessionStore.clear())

  it('lists variants in display order with size, color swatch, stock and status', async () => {
    setup({}, makeAdminProductDetails({ variants: [whiteS, makeAdminVariant({ size: null })] }))

    const table = await within(await screen.findByRole('region', { name: 'Variants' })).findByRole('table', { name: 'Variants in display order' })
    const [first, second] = within(table).getAllByRole('row').slice(1)
    expect(within(first!).getByRole('rowheader')).toHaveTextContent('LS-NAVY-M')
    expect(first).toHaveTextContent('One size')
    expect(first).toHaveTextContent('Navy')
    expect(first!.querySelector('[data-swatch]')).toHaveAttribute('data-swatch', '#1f2a44')
    expect(within(first!).getByRole('textbox', { name: 'Stock of LS-NAVY-M (One size, Navy)' })).toHaveValue('5')
    expect(first).toHaveTextContent('Active')
    expect(second).toHaveTextContent('White')
    // An unsafe hex value is never used as CSS.
    expect(second!.querySelector('[data-swatch]')).toHaveAttribute('data-swatch', 'fallback')
    expect(second).toHaveTextContent('Inactive')
    expect(within(second!).getByRole('button', { name: 'Activate LS-WHITE-S (S, White)' })).toBeInTheDocument()
  })

  it('asks for the first variant when the product has none', async () => {
    const { user } = setup({}, makeAdminProductDetails({ variants: [] }))

    const region = await screen.findByRole('region', { name: 'Variants' })
    expect(within(region).getByRole('heading', { name: 'No variants yet' })).toBeInTheDocument()
    await user.click(within(region).getByRole('button', { name: 'Add variant' }))

    expect(within(region).getByRole('heading', { level: 3, name: 'Add variant' })).toHaveFocus()
  })

  it('validates a new variant before sending it', async () => {
    const { backend, user } = setup({})
    await user.click(await within(await screen.findByRole('region', { name: 'Variants' })).findByRole('button', { name: 'Add variant' }))

    await user.type(textbox('Color code'), 'Light Blue')
    await user.type(textbox('Swatch color'), 'blue')
    await user.clear(textbox('Stock'))
    await user.type(textbox('Stock'), '-1')
    await user.click(within(screen.getByRole('region', { name: 'Add variant' })).getByRole('button', { name: 'Add variant' }))

    expect(textbox('SKU')).toHaveAccessibleDescription('Enter a value.')
    expect(textbox('Color code')).toHaveAccessibleDescription(expect.stringContaining('Use lowercase letters, digits and single hyphens'))
    expect(textbox('Swatch color')).toHaveAccessibleDescription(expect.stringContaining('Enter a color as #RRGGBB'))
    expect(textbox('Stock')).toHaveAccessibleDescription('Enter a whole number from 0 to 1,000,000.')
    expect(textbox('Color name (Arabic)')).toHaveAttribute('aria-invalid', 'true')
    expect(backend.requestsTo(ADD_VARIANT)).toHaveLength(0)
  })

  it('adds a variant, reloads the product and returns focus to "Add variant"', async () => {
    const added = makeAdminVariant({ id: 'var-3', sku: 'LS-BLUE-L', size: 'L', color: { code: 'light-blue', name: { he: 'תכלת', en: 'Light blue', ar: 'أزرق فاتح' }, hexCode: '#a8c8e8' }, stockQuantity: 3 })
    const { backend, store, user } = setup({
      [ADD_VARIANT]: () => {
        store.set({ variants: [makeAdminVariant(), added] })
        return { status: 201, body: added }
      },
    })
    const region = await screen.findByRole('region', { name: 'Variants' })
    const addButton = await within(region).findByRole('button', { name: 'Add variant' })
    await user.click(addButton)

    await user.type(textbox('SKU'), 'LS-BLUE-L')
    await user.selectOptions(screen.getByRole('combobox', { name: 'Size' }), 'L')
    await user.type(textbox('Color code'), 'light-blue')
    await user.type(textbox('Swatch color'), '#a8c8e8')
    await user.type(textbox('Color name (Hebrew)'), 'תכלת')
    await user.type(textbox('Color name (English)'), 'Light blue')
    await user.type(textbox('Color name (Arabic)'), 'أزرق فاتح')
    await user.clear(textbox('Stock'))
    await user.type(textbox('Stock'), '3')
    await user.click(within(screen.getByRole('region', { name: 'Add variant' })).getByRole('button', { name: 'Add variant' }))

    expect(await within(region).findByText('Variant added.')).toBeInTheDocument()
    expect(within(region).getByRole('rowheader', { name: 'LS-BLUE-L' })).toBeInTheDocument()
    await waitFor(() => expect(within(region).getByRole('button', { name: 'Add variant' })).toHaveFocus())
    expect(backend.requestsTo(ADD_VARIANT)[0]?.body).toEqual({
      sku: 'LS-BLUE-L',
      size: 'L',
      color: { code: 'light-blue', name: { he: 'תכלת', en: 'Light blue', ar: 'أزرق فاتح' }, hexCode: '#a8c8e8' },
      displayOrder: 0,
      stockQuantity: 3,
      active: true,
    })
  })

  it.each([
    ['VARIANT_ALREADY_EXISTS', 'Size', 'This product already has a variant with this size and color.'],
    ['SKU_EXISTS', 'SKU', 'This SKU is already used. Choose another one.'],
  ])('shows 409 %s on the %s field', async (code, field, message) => {
    const { user } = setup({ [ADD_VARIANT]: () => problem(409, code) })
    await user.click(await within(await screen.findByRole('region', { name: 'Variants' })).findByRole('button', { name: 'Add variant' }))
    await user.type(textbox('SKU'), 'LS-NAVY-M2')
    await user.selectOptions(screen.getByRole('combobox', { name: 'Size' }), 'M')
    await user.type(textbox('Color code'), 'navy')
    for (const language of ['Hebrew', 'English', 'Arabic']) await user.type(textbox(`Color name (${language})`), 'Navy')
    await user.click(within(screen.getByRole('region', { name: 'Add variant' })).getByRole('button', { name: 'Add variant' }))

    const control = field === 'Size' ? screen.getByRole('combobox', { name: 'Size' }) : textbox('SKU')
    await waitFor(() => expect(control).toHaveAccessibleDescription(message))
    expect(control).toHaveFocus()
  })

  it('edits a variant without sending stock or status', async () => {
    const { backend, store, user } = setup({
      [`PUT ${VARIANT}`]: () => {
        store.set({ variants: [makeAdminVariant({ sku: 'LS-NAVY-MD' })] })
        return ok({})
      },
    })
    const region = await screen.findByRole('region', { name: 'Variants' })
    await user.click(await within(region).findByRole('button', { name: 'Edit LS-NAVY-M (M, Navy)' }))

    expect(within(region).getByRole('heading', { level: 3, name: 'Edit variant LS-NAVY-M' })).toHaveFocus()
    expect(screen.queryByRole('textbox', { name: 'Stock' })).not.toBeInTheDocument()
    await user.clear(textbox('SKU'))
    await user.type(textbox('SKU'), 'LS-NAVY-MD')
    await user.click(within(region).getByRole('button', { name: 'Save changes' }))

    expect(await within(region).findByText('Variant saved.')).toBeInTheDocument()
    expect(backend.requestsTo(`PUT ${VARIANT}`)[0]?.body).toEqual({
      sku: 'LS-NAVY-MD',
      size: 'M',
      color: { code: 'navy', name: { he: 'כחול כהה', en: 'Navy', ar: 'كحلي' }, hexCode: '#1f2a44' },
      displayOrder: 1,
    })
  })

  it('deactivates a variant', async () => {
    const { backend, store, user } = setup({
      [`PATCH ${VARIANT}/status`]: () => {
        store.set({ variants: [makeAdminVariant({ active: false })] })
        return ok({})
      },
    })
    const region = await screen.findByRole('region', { name: 'Variants' })

    await user.click(await within(region).findByRole('button', { name: 'Deactivate LS-NAVY-M (M, Navy)' }))

    expect(await within(region).findByText("Variant LS-NAVY-M is now inactive and can't be bought.")).toBeInTheDocument()
    expect(within(region).getByRole('button', { name: 'Activate LS-NAVY-M (M, Navy)' })).toBeInTheDocument()
    expect(backend.requestsTo(`PATCH ${VARIANT}/status`)[0]?.body).toEqual({ active: false })
  })
})

