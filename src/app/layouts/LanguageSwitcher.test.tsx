import { screen, waitFor } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import { getCart } from '@/features/cart/api/cartApi'
import { writeCartId } from '@/features/cart/utils/cartIdStorage'
import { LANGUAGE_STORAGE_KEY } from '@/shared/i18n/language'
import { CART_ID, makeCart, makeCartItem } from '@/test/cart'
import { renderApp } from '@/test/renderApp'

vi.mock('@/features/cart/api/cartApi')

describe('LanguageSwitcher', () => {
  it('offers each language labelled in its own language', async () => {
    renderApp('/cart')

    const select = await screen.findByRole('combobox', { name: 'Language' })
    const options = screen.getAllByRole('option')
    expect(options.map((option) => [option.textContent, option.getAttribute('lang')])).toEqual([
      ['עברית', 'he'],
      ['English', 'en'],
      ['العربية', 'ar'],
    ])
    expect(select).toHaveValue('en')
  })

  it('is reachable by keyboard and switches text, title and direction without leaving the page or the cart', async () => {
    writeCartId(CART_ID)
    vi.mocked(getCart).mockResolvedValue(makeCart({ items: [makeCartItem()], itemCount: 2 }))
    const { router, user } = renderApp('/cart')
    expect(await screen.findByRole('heading', { level: 1, name: 'Your cart' })).toBeInTheDocument()
    expect(await screen.findByRole('heading', { name: 'Linen Shirt' })).toBeInTheDocument()

    // Skip link → brand → product search box → Search button → Categories → Sign in → Cart → language select.
    await user.tab()
    await user.tab()
    await user.tab()
    await user.tab()
    await user.tab()
    await user.tab()
    await user.tab()
    await user.tab()
    const select = screen.getByRole('combobox', { name: 'Language' })
    expect(select).toHaveFocus()

    await user.selectOptions(select, 'he')

    expect(await screen.findByRole('heading', { level: 1, name: 'העגלה שלך' })).toBeInTheDocument()
    expect(screen.getByRole('combobox', { name: 'שפה' })).toHaveValue('he')
    expect(document.documentElement).toHaveAttribute('lang', 'he')
    expect(document.documentElement).toHaveAttribute('dir', 'rtl')
    await waitFor(() => expect(document.title).toBe('העגלה שלך | Clothing Store'))
    expect(screen.getByRole('link', { name: 'עגלה, 2 פריטים' })).toHaveAttribute('href', '/cart')
    // Same route and the same cart (no reload); the cart lines are fetched once more, in the new content language.
    expect(router.state.location.pathname).toBe('/cart')
    expect(screen.getByRole('heading', { name: 'Linen Shirt' })).toBeInTheDocument()
    await waitFor(() => expect(getCart).toHaveBeenCalledTimes(2))
    expect(getCart).toHaveBeenLastCalledWith(CART_ID, 'he')
    expect(localStorage.getItem(LANGUAGE_STORAGE_KEY)).toBe('he')

    await user.selectOptions(screen.getByRole('combobox', { name: 'שפה' }), 'ar')

    expect(await screen.findByRole('heading', { level: 1, name: 'سلة التسوق' })).toBeInTheDocument()
    expect(document.documentElement).toHaveAttribute('dir', 'rtl')
    expect(screen.getByRole('link', { name: 'السلة، منتجان' })).toBeInTheDocument()

    await user.selectOptions(screen.getByRole('combobox', { name: 'اللغة' }), 'en')

    expect(await screen.findByRole('heading', { level: 1, name: 'Your cart' })).toBeInTheDocument()
    expect(document.documentElement).toHaveAttribute('dir', 'ltr')
    expect(localStorage.getItem(LANGUAGE_STORAGE_KEY)).toBe('en')
  })
})
