import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { act, renderHook, screen, waitFor, within } from '@testing-library/react'
import type { ReactNode } from 'react'
import { describe, expect, it } from 'vitest'
import type { CartResponse } from '@/features/cart'
import { cartKeys } from '@/features/cart/hooks/cartKeys'
import { useAddToCart } from '@/features/cart/hooks/useAddToCart'
import { readCartId, writeCartId } from '@/features/cart/utils/cartIdStorage'
import { i18n } from '@/shared/i18n/i18n'
import type { Language } from '@/shared/i18n/language'
import { CART_ID } from '@/test/cart'
import { installLocalizedStore, TEXT } from '@/test/localizedStore'
import { renderApp } from '@/test/renderApp'

/**
 * Cart operations across a language switch, through the real services and `httpClient` with a fake transport.
 * Every request of one operation is sent in the language the operation started in, and the response is cached
 * under that language; the cart in the newly selected language is refetched.
 */
const switchTo = (language: Language) => act(() => i18n.changeLanguage(language))

const cachedCart = (queryClient: QueryClient, language: Language) =>
  queryClient.getQueryData<CartResponse>(cartKeys.detail(CART_ID, language))

function renderAddToCart() {
  const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  const wrapper = ({ children }: { children: ReactNode }) => <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
  const { result } = renderHook(() => useAddToCart(), { wrapper })
  return { result, queryClient }
}

const item = { variantId: 'v-white-m', quantity: 1 }

describe('cart operations across a language switch', () => {
  // Regression (QA D1): POST /cart and POST /cart/items used to read the language separately.
  it('sends every request of an add that creates the cart in the language the add started in', async () => {
    const api = installLocalizedStore()
    const held = api.hold('POST /cart')
    const { result, queryClient } = renderAddToCart()

    act(() => result.current.mutate(item))
    await waitFor(() => expect(api.requestsTo('POST /cart')).toHaveLength(1))
    await switchTo('he')
    held.release()
    await waitFor(() => expect(result.current.isSuccess).toBe(true))

    expect(api.languagesOf('POST /cart')).toEqual(['en'])
    expect(api.languagesOf('POST /cart/items')).toEqual(['en'])
    expect(cachedCart(queryClient, 'en')?.items[0]?.productName).toBe(TEXT.linenShirt.en)
    expect(cachedCart(queryClient, 'he')).toBeUndefined()
    expect(readCartId()).toBe(CART_ID)
  })

  it('keeps the start language through the CART_NOT_FOUND retry (new cart, add again)', async () => {
    writeCartId('stale-cart')
    const api = installLocalizedStore()
    const held = api.hold('POST /cart')
    const { result, queryClient } = renderAddToCart()

    act(() => result.current.mutate(item))
    await waitFor(() => expect(api.requestsTo('POST /cart')).toHaveLength(1))
    await switchTo('ar')
    held.release()
    await waitFor(() => expect(result.current.isSuccess).toBe(true))

    expect(api.sent.map((r) => `${r.method} ${r.url} ${r.cartId ?? '-'} ${r.acceptLanguage}`)).toEqual([
      'POST /cart/items stale-cart en',
      'POST /cart - en',
      `POST /cart/items ${CART_ID} en`,
    ])
    expect(cachedCart(queryClient, 'en')?.items[0]?.productName).toBe(TEXT.linenShirt.en)
  })

  it('add on the product page during a switch: cached under the start language, the new language is refetched', async () => {
    writeCartId(CART_ID)
    const api = installLocalizedStore({ cart: [] })
    const { user, router, queryClient } = renderApp('/products/linen-shirt')
    await user.click(await screen.findByRole('radio', { name: 'White' }))
    await user.click(screen.getByRole('radio', { name: 'M' }))
    const held = api.hold('POST /cart/items')

    await user.click(screen.getByRole('button', { name: 'Add to cart' }))
    await waitFor(() => expect(api.requestsTo('POST /cart/items')).toHaveLength(1))
    await switchTo('he')
    expect(await screen.findByRole('heading', { level: 1, name: TEXT.linenShirt.he })).toBeInTheDocument()
    held.release()

    expect(await screen.findByRole('link', { name: 'עגלה, פריט אחד' })).toHaveAttribute('href', '/cart')
    expect(api.languagesOf('POST /cart/items')).toEqual(['en'])
    expect(cachedCart(queryClient, 'en')?.items[0]?.productName).toBe(TEXT.linenShirt.en)
    await waitFor(() => expect(cachedCart(queryClient, 'he')?.items[0]?.productName).toBe(TEXT.linenShirt.he))
    expect(api.languagesOf('GET /cart').at(-1)).toBe('he')

    await act(() => router.navigate('/cart'))

    const line = (await screen.findByRole('heading', { level: 2, name: TEXT.linenShirt.he })).closest('li')!
    expect(within(line).getByText('צבע:').nextElementSibling).toHaveTextContent(TEXT.white.he)
  })

  it('quantity update on the cart page during a switch shows the confirmed quantity in the new language', async () => {
    writeCartId(CART_ID)
    const api = installLocalizedStore({ cart: [{ variantId: 'v-white-m', quantity: 1 }] })
    const { user } = renderApp('/cart')
    expect(await screen.findByRole('heading', { level: 2, name: TEXT.linenShirt.en })).toBeInTheDocument()
    const held = api.hold('PATCH /cart/items/v-white-m')

    await user.click(screen.getByRole('button', { name: 'Increase quantity' }))
    await waitFor(() => expect(api.requestsTo('PATCH /cart/items/v-white-m')).toHaveLength(1))
    await switchTo('he')
    expect(await screen.findByRole('heading', { level: 2, name: TEXT.linenShirt.he })).toBeInTheDocument()
    held.release()

    await waitFor(() => expect(screen.getByRole('group', { name: `כמות עבור ${TEXT.linenShirt.he}` })).toHaveTextContent('2'))
    expect(screen.getByRole('link', { name: 'עגלה, 2 פריטים' })).toBeInTheDocument()
    expect(screen.queryByText(TEXT.linenShirt.en)).not.toBeInTheDocument()
    expect(api.languagesOf('PATCH /cart/items/v-white-m')).toEqual(['en'])
    expect(api.languagesOf('GET /cart').at(-1)).toBe('he')
  })

  it('removal on the cart page during a switch ends with the empty cart in the new language', async () => {
    writeCartId(CART_ID)
    const api = installLocalizedStore({ cart: [{ variantId: 'v-white-m', quantity: 1 }] })
    const { user } = renderApp('/cart')
    expect(await screen.findByRole('heading', { level: 2, name: TEXT.linenShirt.en })).toBeInTheDocument()
    const held = api.hold('DELETE /cart/items/v-white-m')

    await user.click(screen.getByRole('button', { name: `Remove ${TEXT.linenShirt.en}` }))
    await waitFor(() => expect(api.requestsTo('DELETE /cart/items/v-white-m')).toHaveLength(1))
    await switchTo('he')
    held.release()

    expect(await screen.findByRole('heading', { name: 'העגלה שלך ריקה' })).toBeInTheDocument()
    expect(screen.queryByText(TEXT.linenShirt.he)).not.toBeInTheDocument()
    expect(api.languagesOf('DELETE /cart/items/v-white-m')).toEqual(['en'])
  })

  it('a switch on the cart page refetches the cart, keeping the lines visible until it arrives; switching back uses the cache', async () => {
    writeCartId(CART_ID)
    const api = installLocalizedStore({ cart: [{ variantId: 'v-white-m', quantity: 1 }] })
    renderApp('/cart')
    expect(await screen.findByRole('heading', { level: 2, name: TEXT.linenShirt.en })).toBeInTheDocument()
    const held = api.hold('GET /cart')

    await switchTo('he')

    await waitFor(() => expect(api.languagesOf('GET /cart')).toEqual(['en', 'he']))
    expect(screen.getByRole('heading', { level: 2, name: TEXT.linenShirt.en })).toBeInTheDocument()
    expect(screen.queryByText('טוען את העגלה')).not.toBeInTheDocument()
    held.release()
    expect(await screen.findByRole('heading', { level: 2, name: TEXT.linenShirt.he })).toBeInTheDocument()

    const heldAgain = api.hold('GET /cart')
    await switchTo('en')

    // The English cart is shown from the cache at once and refreshed (cart data is always revalidated).
    expect(screen.getByRole('heading', { level: 2, name: TEXT.linenShirt.en })).toBeInTheDocument()
    await waitFor(() => expect(api.languagesOf('GET /cart')).toEqual(['en', 'he', 'en']))
    heldAgain.release()
    await waitFor(() => expect(screen.getByRole('heading', { level: 2, name: TEXT.linenShirt.en })).toBeInTheDocument())
  })
})
