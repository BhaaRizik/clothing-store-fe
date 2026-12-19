import { screen, waitFor, within } from '@testing-library/react'
import { afterEach, describe, expect, it } from 'vitest'
import { adminSessionStore } from '@/features/admin'
import { ADMIN_TOKEN, adminProfile, signInAdmin } from '@/test/admin'
import { makeAdminCategory, makeAdminProductDetails, makeAdminVariant, PRODUCT_ID } from '@/test/adminCatalog'
import { installFakeBackend, ok, problem, type Handler } from '@/test/fakeBackend'
import { renderApp } from '@/test/renderApp'

const PRODUCT_PATH = `/admin/products/${PRODUCT_ID}`
const STOCK = `PUT ${PRODUCT_PATH}/variants/var-1/stock`
const LABEL = 'LS-NAVY-M (M, Navy)'

function setup(stock: (setStock: (value: number) => void) => Handler) {
  signInAdmin()
  let stockQuantity = 5
  const setStock = (value: number) => {
    stockQuantity = value
  }
  const backend = installFakeBackend({
    'GET /admin/me': () => ok(adminProfile),
    'GET /admin/categories': () => ok([makeAdminCategory()]),
    [`GET ${PRODUCT_PATH}`]: () => ok(makeAdminProductDetails({ variants: [makeAdminVariant({ stockQuantity })] })),
    [STOCK]: stock(setStock),
  })
  return { backend, ...renderApp(PRODUCT_PATH) }
}

const field = () => screen.getByRole('textbox', { name: `Stock of ${LABEL}` })
const save = () => screen.getByRole('button', { name: `Save stock of ${LABEL}` })

describe('variant stock editor', () => {
  afterEach(() => adminSessionStore.clear())

  it('saves the stock together with the value it was showing', async () => {
    const { backend, user } = setup((setStock) => ({ request }) => {
      setStock((request.body as { stockQuantity: number }).stockQuantity)
      return ok({})
    })
    // The first test of the file also loads the lazy admin routes, which can take longer than findBy's default under load.
    expect(await screen.findByRole('textbox', { name: `Stock of ${LABEL}` }, { timeout: 5000 })).toHaveValue('5')

    await user.clear(field())
    await user.type(field(), '12')
    await user.click(save())

    const variants = screen.getByRole('region', { name: 'Variants' })
    expect(await within(variants).findByText('Stock saved: 12.')).toBeInTheDocument()
    expect(field()).toHaveValue('12')
    const [request] = backend.requestsTo(STOCK)
    expect(request?.body).toEqual({ stockQuantity: 12, expectedStockQuantity: 5 })
    expect(request?.authorization).toBe(`Bearer ${ADMIN_TOKEN}`)
  })

  it.each(['-1', '2.5', 'ten', '', '1000001'])('refuses %j without sending it', async (value) => {
    const { backend, user } = setup(() => () => ok({}))
    await screen.findByRole('textbox', { name: `Stock of ${LABEL}` })

    await user.clear(field())
    if (value) await user.type(field(), value)
    await user.click(save())

    expect(field()).toHaveAttribute('aria-invalid', 'true')
    expect(field()).toHaveAccessibleDescription('Enter a whole number from 0 to 1,000,000.')
    expect(backend.requestsTo(STOCK)).toHaveLength(0)
  })

  it('shows the current stock after a conflict (409 STOCK_CONFLICT) and sends the next try against it', async () => {
    let calls = 0
    const { backend, user } = setup((setStock) => () => {
      if (++calls === 1) {
        setStock(3)
        return problem(409, 'STOCK_CONFLICT', { currentStockQuantity: 3 })
      }
      setStock(8)
      return ok({})
    })
    await screen.findByRole('textbox', { name: `Stock of ${LABEL}` })

    await user.clear(field())
    await user.type(field(), '9')
    await user.click(save())

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'The stock changed meanwhile. The current stock is 3. Check it and save again.',
    )
    await waitFor(() => expect(field()).toHaveValue('3'))

    await user.clear(field())
    await user.type(field(), '8')
    await user.click(save())

    expect(await screen.findByText('Stock saved: 8.')).toBeInTheDocument()
    expect(backend.requestsTo(STOCK).map((request) => request.body)).toEqual([
      { stockQuantity: 9, expectedStockQuantity: 5 },
      { stockQuantity: 8, expectedStockQuantity: 3 },
    ])
  })

  it('shows the reloaded stock after a conflict whose body has no current stock', async () => {
    const { user } = setup((setStock) => () => {
      setStock(4)
      return problem(409, 'STOCK_CONFLICT')
    })
    await screen.findByRole('textbox', { name: `Stock of ${LABEL}` })

    await user.click(save())

    expect(await screen.findByRole('alert')).toHaveTextContent('The current stock is 4.')
    expect(field()).toHaveValue('4')
  })
})
