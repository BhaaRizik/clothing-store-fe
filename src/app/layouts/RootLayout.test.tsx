import { act, screen, within } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { customerSessionStore } from '@/features/auth'
import { getCategories } from '@/features/categories/api/categoryApi'
import { signInCustomer } from '@/test/customer'
import { makeCategory, serverError } from '@/test/fixtures'
import { footerNav, siteHeader } from '@/test/layout'
import { renderApp } from '@/test/renderApp'

vi.mock('@/features/categories/api/categoryApi')
vi.mock('@/features/cart/api/cartApi')

const hrefs = (links: HTMLElement[]) => links.map((link) => [link.textContent, link.getAttribute('href')])

describe('RootLayout footer', () => {
  afterEach(() => customerSessionStore.clear())

  it('links to every category and to the signed-out account pages, all of them real routes', async () => {
    vi.mocked(getCategories).mockResolvedValue([
      makeCategory({ id: 'c-1', slug: 'women', name: 'Women' }),
      makeCategory({ id: 'c-2', slug: 'men', name: 'Men' }),
    ])
    renderApp('/cart')

    expect(await screen.findByRole('heading', { name: 'Your cart is empty' })).toBeInTheDocument()
    const shop = within(footerNav().getByRole('region', { name: 'Shop' }))
    expect(await shop.findByRole('link', { name: 'Men' })).toBeInTheDocument()
    expect(hrefs(shop.getAllByRole('link'))).toEqual([
      ['All categories', '/categories'],
      ['Women', '/categories/women'],
      ['Men', '/categories/men'],
    ])
    const account = within(footerNav().getByRole('region', { name: 'My account' }))
    expect(hrefs(account.getAllByRole('link'))).toEqual([
      ['Sign in', '/sign-in'],
      ['Create an account', '/register'],
      ['Cart', '/cart'],
    ])
    expect(footerNav().queryByRole('button')).not.toBeInTheDocument()
  })

  it('shows "My orders" instead of sign in and register when signed in, and follows the session', async () => {
    vi.mocked(getCategories).mockResolvedValue([])
    signInCustomer()
    renderApp('/cart')

    expect(await screen.findByRole('heading', { name: 'Your cart is empty' })).toBeInTheDocument()
    const account = () => within(footerNav().getByRole('region', { name: 'My account' }))
    expect(hrefs(account().getAllByRole('link'))).toEqual([
      ['My orders', '/account/orders'],
      ['Cart', '/cart'],
    ])

    act(() => customerSessionStore.clear())

    expect(await account().findByRole('link', { name: 'Sign in' })).toHaveAttribute('href', '/sign-in')
    expect(account().queryByRole('link', { name: 'My orders' })).not.toBeInTheDocument()
  })

  it('keeps only "All categories" in the shop column when the categories cannot be loaded', async () => {
    vi.mocked(getCategories).mockRejectedValue(serverError())
    renderApp('/cart')

    expect(await screen.findByRole('heading', { name: 'Your cart is empty' })).toBeInTheDocument()
    await vi.waitFor(() => expect(getCategories).toHaveBeenCalled())
    const shop = within(footerNav().getByRole('region', { name: 'Shop' }))
    expect(hrefs(shop.getAllByRole('link'))).toEqual([['All categories', '/categories']])
    // The header falls back to its "Categories" link.
    expect(siteHeader().getByRole('link', { name: 'Categories' })).toHaveAttribute('href', '/categories')
  })

  it('shows the store name and copyright, and the footer is an ink section', async () => {
    vi.mocked(getCategories).mockResolvedValue([])
    renderApp('/cart')

    const footer = await screen.findByRole('contentinfo')
    expect(footer).toHaveAttribute('data-surface', 'inverse')
    expect(footer).toHaveTextContent('Clothing Store')
    expect(footer).toHaveTextContent(`© ${new Date().getFullYear()} Clothing Store`)
    expect(within(footer).queryByRole('link', { name: 'Clothing Store' })).not.toBeInTheDocument()
  })
})

describe('RootLayout header', () => {
  it('orders the tab stops: skip link, wordmark, departments, account, cart, language', async () => {
    vi.mocked(getCategories).mockResolvedValue([
      makeCategory({ id: 'c-1', slug: 'women', name: 'Women' }),
      makeCategory({ id: 'c-2', slug: 'men', name: 'Men' }),
    ])
    const { user } = renderApp('/cart')
    await screen.findByRole('navigation', { name: 'Main' })
    expect(await siteHeader().findByRole('link', { name: 'Men' })).toBeInTheDocument()

    const order: string[] = []
    for (let i = 0; i < 7; i += 1) {
      await user.tab()
      const active = document.activeElement as HTMLElement
      order.push(active.getAttribute('aria-label') ?? active.textContent ?? '')
    }
    expect(order.slice(0, 6)).toEqual(['Skip to content', 'Clothing Store', 'Women', 'Men', 'Sign in', 'Cart'])
    expect(screen.getByRole('combobox', { name: 'Language' })).toHaveFocus()
  })

  it('scrolls a focused department fully into view inside the mobile scroller, without smooth motion when reduced', async () => {
    vi.mocked(getCategories).mockResolvedValue([makeCategory({ id: 'c-1', slug: 'women', name: 'Women' })])
    const scrollIntoView = vi.fn()
    const original = HTMLElement.prototype.scrollIntoView
    HTMLElement.prototype.scrollIntoView = scrollIntoView
    const matchMedia = vi.fn((query: string) => ({ matches: query.includes('reduce'), media: query }) as MediaQueryList)
    vi.stubGlobal('matchMedia', matchMedia)
    try {
      renderApp('/cart')
      await screen.findByRole('navigation', { name: 'Main' })
      const women = await siteHeader().findByRole('link', { name: 'Women' })

      act(() => women.focus())

      expect(scrollIntoView).toHaveBeenCalledWith({ inline: 'nearest', block: 'nearest', behavior: 'auto' })
      expect(scrollIntoView.mock.contexts[0]).toBe(women)
    } finally {
      HTMLElement.prototype.scrollIntoView = original
      vi.unstubAllGlobals()
    }
  })
})
