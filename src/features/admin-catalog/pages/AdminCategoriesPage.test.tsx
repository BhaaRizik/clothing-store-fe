import { screen, waitFor, within } from '@testing-library/react'
import { afterEach, describe, expect, it } from 'vitest'
import { adminSessionStore } from '@/features/admin'
import { ADMIN_TOKEN, adminProfile, signInAdmin } from '@/test/admin'
import { makeAdminCategory, menCategory } from '@/test/adminCatalog'
import { installFakeBackend, ok, problem, type Handler } from '@/test/fakeBackend'
import { countH1 } from '@/test/fixtures'
import { renderApp } from '@/test/renderApp'
import type { AdminCategory } from '../types/adminCatalog'

const LIST = 'GET /admin/categories'
const CREATE = 'POST /admin/categories'

function setup(routes: Record<string, Handler>, url = '/admin/categories') {
  signInAdmin()
  const backend = installFakeBackend({ 'GET /admin/me': () => ok(adminProfile), ...routes })
  return { backend, ...renderApp(url) }
}

/** A backend keeping its categories in memory, so writes show up in the next list. */
function categoryStore(initial: AdminCategory[]) {
  let categories = initial
  return {
    list: () => ok(categories),
    replace: (next: AdminCategory[]) => {
      categories = next
    },
  }
}

const row = (name: string) => screen.getByRole('rowheader', { name }).closest('tr')!

describe('AdminCategoriesPage', () => {
  afterEach(() => adminSessionStore.clear())

  it('lists categories in display order with slug, product counts and status, sending the admin token', async () => {
    const { backend } = setup({ [LIST]: () => ok([menCategory(), makeAdminCategory()]) })

    // The first test of the file also loads the lazy admin routes, which can take longer than findBy's default under load.
    const table = await screen.findByRole('table', { name: 'Categories in display order' }, { timeout: 5000 })
    expect(screen.getByRole('heading', { level: 1, name: 'Categories' })).toBeInTheDocument()
    expect(countH1()).toBe(1)
    const rows = within(table).getAllByRole('row').slice(1)
    expect(rows.map((item) => within(item).getByRole('rowheader').textContent)).toEqual(['Women', 'Men'])
    expect(rows[0]).toHaveTextContent('women')
    expect(rows[0]).toHaveTextContent('3 active of 5')
    expect(rows[0]).toHaveTextContent('Active')
    expect(within(rows[0]!).getByRole('button', { name: 'Deactivate Women' })).toBeEnabled()
    expect(rows[1]).toHaveTextContent('Inactive')
    expect(within(rows[1]!).getByRole('button', { name: 'Activate Men' })).toBeEnabled()
    expect(backend.requestsTo(LIST)[0]?.authorization).toBe(`Bearer ${ADMIN_TOKEN}`)
  })

  it('shows an empty state whose action opens the create form', async () => {
    const { user } = setup({ [LIST]: () => ok([]) })

    await user.click(await screen.findByRole('button', { name: 'New category' }))

    expect(screen.getByRole('heading', { level: 2, name: 'New category' })).toHaveFocus()
  })

  it('shows an error with retry when the categories cannot be loaded', async () => {
    let calls = 0
    const { user } = setup({ [LIST]: () => (++calls === 1 ? problem(503, 'SERVICE_UNAVAILABLE') : ok([makeAdminCategory()])) })

    const alert = await screen.findByRole('alert')
    expect(alert).toHaveTextContent("We couldn't load the categories")
    await user.click(within(alert).getByRole('button', { name: 'Try again' }))

    expect(await screen.findByRole('rowheader', { name: 'Women' })).toBeInTheDocument()
  })

  it('validates the create form before sending anything', async () => {
    const { backend, user } = setup({ [LIST]: () => ok([makeAdminCategory()]) })
    await user.click(await screen.findByRole('button', { name: 'New category' }))

    await user.type(screen.getByRole('textbox', { name: 'Slug' }), 'Summer Dresses')
    await user.type(screen.getByRole('textbox', { name: 'Image URL' }), 'javascript:alert(1)')
    await user.click(screen.getByRole('button', { name: 'Create category' }))

    expect(screen.getByRole('textbox', { name: 'Slug' })).toHaveAccessibleDescription(
      expect.stringContaining('Use lowercase letters, digits and single hyphens'),
    )
    expect(screen.getByRole('textbox', { name: 'Name (Hebrew)' })).toHaveAttribute('aria-invalid', 'true')
    expect(screen.getByRole('textbox', { name: 'Name (Arabic)' })).toHaveAttribute('aria-invalid', 'true')
    expect(screen.getByRole('textbox', { name: 'Image URL' })).toHaveAccessibleDescription(
      expect.stringContaining('Enter an https:// address or a path starting with /images/.'),
    )
    expect(backend.requestsTo(CREATE)).toHaveLength(0)
  })

  it('creates a category, reloads the list and returns focus to "New category"', async () => {
    const store = categoryStore([makeAdminCategory()])
    const created = menCategory({ active: true })
    const { backend, user } = setup({
      [LIST]: store.list,
      [CREATE]: () => {
        store.replace([makeAdminCategory(), created])
        return { status: 201, body: created }
      },
    })
    await user.click(await screen.findByRole('button', { name: 'New category' }))

    await user.type(screen.getByRole('textbox', { name: 'Slug' }), 'men')
    await user.type(screen.getByRole('textbox', { name: 'Name (Hebrew)' }), 'גברים')
    await user.type(screen.getByRole('textbox', { name: 'Name (English)' }), 'Men')
    await user.type(screen.getByRole('textbox', { name: 'Name (Arabic)' }), 'رجال')
    await user.type(screen.getByRole('textbox', { name: 'Description (English)' }), '  Shirts and trousers ')
    await user.clear(screen.getByRole('textbox', { name: 'Display order' }))
    await user.type(screen.getByRole('textbox', { name: 'Display order' }), '2')
    await user.click(screen.getByRole('button', { name: 'Create category' }))

    expect(await screen.findByText('Category created.')).toBeInTheDocument()
    expect(screen.queryByRole('heading', { name: 'New category' })).not.toBeInTheDocument()
    expect(screen.getByRole('rowheader', { name: 'Men' })).toBeInTheDocument()
    await waitFor(() => expect(screen.getByRole('button', { name: 'New category' })).toHaveFocus())
    expect(backend.requestsTo(CREATE)[0]?.body).toEqual({
      slug: 'men',
      name: { he: 'גברים', en: 'Men', ar: 'رجال' },
      description: { en: 'Shirts and trousers' },
      imageUrl: null,
      displayOrder: 2,
      active: true,
    })
    expect(backend.requestsTo(CREATE)[0]?.authorization).toBe(`Bearer ${ADMIN_TOKEN}`)
  })

  it('shows a taken slug on the slug field (409 CATEGORY_SLUG_EXISTS)', async () => {
    const { user } = setup({ [LIST]: () => ok([makeAdminCategory()]), [CREATE]: () => problem(409, 'CATEGORY_SLUG_EXISTS') })
    await user.click(await screen.findByRole('button', { name: 'New category' }))
    await user.type(screen.getByRole('textbox', { name: 'Slug' }), 'women')
    for (const language of ['Hebrew', 'English', 'Arabic']) {
      await user.type(screen.getByRole('textbox', { name: `Name (${language})` }), 'Women')
    }
    await user.click(screen.getByRole('button', { name: 'Create category' }))

    await waitFor(() =>
      expect(screen.getByRole('textbox', { name: 'Slug' })).toHaveAccessibleDescription(
        expect.stringContaining('This slug is already used.'),
      ),
    )
    expect(screen.getByRole('textbox', { name: 'Slug' })).toHaveFocus()
  })

  it('shows backend field errors on the matching fields (400 VALIDATION_ERROR)', async () => {
    const { user } = setup({
      [LIST]: () => ok([makeAdminCategory()]),
      [CREATE]: () => problem(400, 'VALIDATION_ERROR', { errors: [{ field: 'name.ar', message: 'must not be blank' }] }),
    })
    await user.click(await screen.findByRole('button', { name: 'New category' }))
    await user.type(screen.getByRole('textbox', { name: 'Slug' }), 'kids')
    for (const language of ['Hebrew', 'English', 'Arabic']) {
      await user.type(screen.getByRole('textbox', { name: `Name (${language})` }), 'Kids')
    }
    await user.click(screen.getByRole('button', { name: 'Create category' }))

    await waitFor(() =>
      expect(screen.getByRole('textbox', { name: 'Name (Arabic)' })).toHaveAccessibleDescription('must not be blank'),
    )
  })

  it('edits a category without changing its slug or status', async () => {
    const store = categoryStore([makeAdminCategory()])
    const UPDATE = 'PUT /admin/categories/cat-1'
    const { backend, user } = setup({
      [LIST]: store.list,
      [UPDATE]: ({ request }) => {
        store.replace([makeAdminCategory({ name: { he: 'נשים', en: 'Womenswear', ar: 'نساء' } })])
        return ok(request.body)
      },
    })
    const edit = await screen.findByRole('button', { name: 'Edit Women' })
    await user.click(edit)

    expect(screen.getByRole('heading', { level: 2, name: 'Edit category women' })).toHaveFocus()
    expect(screen.getByRole('textbox', { name: 'Slug' })).toHaveAttribute('readonly')
    expect(screen.queryByRole('checkbox')).not.toBeInTheDocument()
    const english = screen.getByRole('textbox', { name: 'Name (English)' })
    expect(english).toHaveValue('Women')
    expect(english).toHaveAttribute('dir', 'ltr')
    expect(screen.getByRole('textbox', { name: 'Name (Hebrew)' })).toHaveAttribute('dir', 'rtl')
    await user.clear(english)
    await user.type(english, 'Womenswear')
    await user.click(screen.getByRole('button', { name: 'Save changes' }))

    expect(await screen.findByText('Category saved.')).toBeInTheDocument()
    expect(screen.getByRole('rowheader', { name: 'Womenswear' })).toBeInTheDocument()
    await waitFor(() => expect(screen.getByRole('button', { name: 'Edit Womenswear' })).toHaveFocus())
    expect(backend.requestsTo(UPDATE)[0]?.body).toEqual({
      name: { he: 'נשים', en: 'Womenswear', ar: 'نساء' },
      description: { en: 'Dresses, tops and more' },
      imageUrl: '/images/catalog/women.svg',
      displayOrder: 1,
    })
  })

  it('closes the form on cancel and returns focus to the button that opened it', async () => {
    const { user } = setup({ [LIST]: () => ok([makeAdminCategory()]) })
    await user.click(await screen.findByRole('button', { name: 'Edit Women' }))

    await user.click(screen.getByRole('button', { name: 'Cancel' }))

    expect(screen.queryByRole('heading', { name: 'Edit category women' })).not.toBeInTheDocument()
    await waitFor(() => expect(screen.getByRole('button', { name: 'Edit Women' })).toHaveFocus())
  })

  it('activates an inactive category', async () => {
    const store = categoryStore([menCategory()])
    const STATUS = 'PATCH /admin/categories/cat-2/status'
    const { backend, user } = setup({
      [LIST]: store.list,
      [STATUS]: () => {
        store.replace([menCategory({ active: true })])
        return ok(menCategory({ active: true }))
      },
    })

    await user.click(await screen.findByRole('button', { name: 'Activate Men' }))

    expect(await screen.findByText('Men is now active and shown in the store.')).toBeInTheDocument()
    expect(within(row('Men')).getByRole('button', { name: 'Deactivate Men' })).toBeInTheDocument()
    expect(backend.requestsTo(STATUS)[0]?.body).toEqual({ active: true })
  })

  it('explains why a category with active products cannot be deactivated (409 CATEGORY_HAS_ACTIVE_PRODUCTS)', async () => {
    const { user } = setup({
      [LIST]: () => ok([makeAdminCategory()]),
      'PATCH /admin/categories/cat-1/status': () => problem(409, 'CATEGORY_HAS_ACTIVE_PRODUCTS'),
    })

    await user.click(await screen.findByRole('button', { name: 'Deactivate Women' }))

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Women still has active products. Deactivate those products or move them to another category first.',
    )
    expect(within(row('Women')).getByText('Active')).toBeInTheDocument()
  })

  it('ends the session when a write is answered 401', async () => {
    const { router, user } = setup({
      [LIST]: () => ok([makeAdminCategory()]),
      'PATCH /admin/categories/cat-1/status': () => problem(401, 'AUTHENTICATION_REQUIRED'),
    })

    await user.click(await screen.findByRole('button', { name: 'Deactivate Women' }))

    expect(await screen.findByRole('heading', { level: 1, name: 'Admin sign in' })).toBeInTheDocument()
    expect(router.state.location.pathname).toBe('/admin/login')
    expect(adminSessionStore.get()).toBeNull()
  })

  it('is linked from the admin home and the admin navigation', async () => {
    const { user, router } = setup({ [LIST]: () => ok([makeAdminCategory()]) }, '/admin')

    expect(await screen.findByRole('link', { name: 'Manage categories' })).toHaveAttribute('href', '/admin/categories')
    await user.click(within(screen.getByRole('navigation', { name: 'Admin' })).getByRole('link', { name: 'Categories' }))

    expect(await screen.findByRole('heading', { level: 1, name: 'Categories' })).toBeInTheDocument()
    expect(router.state.location.pathname).toBe('/admin/categories')
  })
})
