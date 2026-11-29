import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { act, renderHook, waitFor } from '@testing-library/react'
import type { ReactNode } from 'react'
import { describe, expect, it, vi } from 'vitest'
import { cartError, makeCart, makeCartItem } from '@/test/cart'
import { notFound } from '@/test/fixtures'
import { addCartItem, createCart, getCart } from '../api/cartApi'
import { readCartId, writeCartId } from '../utils/cartIdStorage'
import { cartKeys } from './cartKeys'
import { useAddToCart } from './useAddToCart'
import { useCart } from './useCart'

vi.mock('../api/cartApi')

const item = { variantId: 'v1', quantity: 2 }

function setup() {
  const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  const wrapper = ({ children }: { children: ReactNode }) => (
    <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
  )
  const { result } = renderHook(() => ({ add: useAddToCart(), cart: useCart() }), { wrapper })
  return { result, queryClient }
}

describe('useAddToCart', () => {
  it('creates a cart, stores its id and adds the item when there is no cart', async () => {
    const filled = makeCart({ id: 'new-cart', items: [makeCartItem()], itemCount: 2 })
    vi.mocked(createCart).mockResolvedValue(makeCart({ id: 'new-cart' }))
    vi.mocked(addCartItem).mockResolvedValue(filled)
    vi.mocked(getCart).mockResolvedValue(filled)
    const { result, queryClient } = setup()

    await act(() => result.current.add.mutateAsync(item))

    expect(createCart).toHaveBeenCalledTimes(1)
    expect(addCartItem).toHaveBeenCalledWith('new-cart', item, 'en')
    expect(readCartId()).toBe('new-cart')
    expect(queryClient.getQueryData(cartKeys.detail('new-cart', 'en'))).toEqual(filled)
    // Consumers (e.g. the header count) see the new cart.
    await waitFor(() => expect(result.current.cart.cart?.itemCount).toBe(2))
  })

  it('stores the response under the request language and marks the cart in other languages stale', async () => {
    writeCartId('cart-1')
    const filled = makeCart({ id: 'cart-1', items: [makeCartItem()], itemCount: 2 })
    vi.mocked(getCart).mockResolvedValue(makeCart({ id: 'cart-1' }))
    vi.mocked(addCartItem).mockResolvedValue(filled)
    const { result, queryClient } = setup()
    queryClient.setQueryData(cartKeys.detail('cart-1', 'he'), makeCart({ id: 'cart-1' }))
    await waitFor(() => expect(result.current.cart.cart).not.toBeNull())

    await act(() => result.current.add.mutateAsync(item))

    expect(queryClient.getQueryData(cartKeys.detail('cart-1', 'en'))).toEqual(filled)
    expect(queryClient.getQueryState(cartKeys.detail('cart-1', 'en'))?.isInvalidated).toBe(false)
    // The Hebrew copy is outdated: it is refetched when Hebrew is shown again.
    expect(queryClient.getQueryState(cartKeys.detail('cart-1', 'he'))?.isInvalidated).toBe(true)
  })

  it('adds to the stored cart without creating one', async () => {
    writeCartId('cart-1')
    const filled = makeCart({ id: 'cart-1', items: [makeCartItem()], itemCount: 2 })
    vi.mocked(getCart).mockResolvedValue(makeCart({ id: 'cart-1' }))
    vi.mocked(addCartItem).mockResolvedValue(filled)
    const { result } = setup()

    await act(() => result.current.add.mutateAsync(item))

    expect(createCart).not.toHaveBeenCalled()
    expect(addCartItem).toHaveBeenCalledWith('cart-1', item, 'en')
    await waitFor(() => expect(result.current.cart.cart).toEqual(filled))
  })

  it('recreates the cart and retries once when the stored id is stale', async () => {
    writeCartId('stale-cart')
    const filled = makeCart({ id: 'new-cart', items: [makeCartItem()], itemCount: 2 })
    vi.mocked(getCart).mockResolvedValue(filled)
    vi.mocked(createCart).mockResolvedValue(makeCart({ id: 'new-cart' }))
    vi.mocked(addCartItem).mockRejectedValueOnce(notFound('CART_NOT_FOUND')).mockResolvedValueOnce(filled)
    const { result } = setup()

    await act(() => result.current.add.mutateAsync(item))

    expect(addCartItem).toHaveBeenNthCalledWith(1, 'stale-cart', item, 'en')
    expect(addCartItem).toHaveBeenNthCalledWith(2, 'new-cart', item, 'en')
    expect(createCart).toHaveBeenCalledTimes(1)
    expect(readCartId()).toBe('new-cart')
  })

  it('does not retry more than once', async () => {
    writeCartId('stale-cart')
    vi.mocked(getCart).mockResolvedValue(makeCart({ id: 'new-cart' }))
    vi.mocked(createCart).mockResolvedValue(makeCart({ id: 'new-cart' }))
    vi.mocked(addCartItem).mockRejectedValue(notFound('CART_NOT_FOUND'))
    const { result } = setup()

    await act(() => expect(result.current.add.mutateAsync(item)).rejects.toMatchObject({ code: 'CART_NOT_FOUND' }))

    expect(addCartItem).toHaveBeenCalledTimes(2)
    expect(createCart).toHaveBeenCalledTimes(1)
  })

  it('reloads the cart after CART_CONFLICT', async () => {
    writeCartId('cart-1')
    vi.mocked(getCart).mockResolvedValue(makeCart({ id: 'cart-1' }))
    vi.mocked(addCartItem).mockRejectedValue(cartError(409, 'CART_CONFLICT'))
    const { result } = setup()
    await waitFor(() => expect(getCart).toHaveBeenCalledTimes(1))

    await act(() => expect(result.current.add.mutateAsync(item)).rejects.toMatchObject({ code: 'CART_CONFLICT' }))

    await waitFor(() => expect(getCart).toHaveBeenCalledTimes(2))
    expect(createCart).not.toHaveBeenCalled()
    expect(readCartId()).toBe('cart-1')
  })

  it.each([
    ['a 503', cartError(503, 'SERVICE_UNAVAILABLE')],
    ['a timeout', cartError(0, 'TIMEOUT')],
    ['a network error', cartError(0, 'NETWORK_ERROR')],
  ])('reloads the server-confirmed cart and reports no success after %s', async (_label, error) => {
    writeCartId('cart-1')
    const confirmed = makeCart({ id: 'cart-1', items: [makeCartItem()], itemCount: 2 })
    vi.mocked(getCart).mockResolvedValueOnce(makeCart({ id: 'cart-1' })).mockResolvedValue(confirmed)
    vi.mocked(addCartItem).mockRejectedValue(error)
    const { result } = setup()
    await waitFor(() => expect(getCart).toHaveBeenCalledTimes(1))

    await act(() => expect(result.current.add.mutateAsync(item)).rejects.toMatchObject({ code: error.code }))

    await waitFor(() => expect(getCart).toHaveBeenCalledTimes(2))
    await waitFor(() => expect(result.current.cart.cart).toEqual(confirmed))
    expect(result.current.add.isSuccess).toBe(false)
    expect(result.current.add.isError).toBe(true)
    expect(readCartId()).toBe('cart-1')
  })

  it('does not reload the cart after a business failure', async () => {
    writeCartId('cart-1')
    vi.mocked(getCart).mockResolvedValue(makeCart({ id: 'cart-1' }))
    vi.mocked(addCartItem).mockRejectedValue(cartError(409, 'INSUFFICIENT_STOCK'))
    const { result } = setup()
    await waitFor(() => expect(getCart).toHaveBeenCalledTimes(1))

    await act(() => expect(result.current.add.mutateAsync(item)).rejects.toMatchObject({ code: 'INSUFFICIENT_STOCK' }))

    expect(getCart).toHaveBeenCalledTimes(1)
  })

  it('keeps the cart id and rejects with the API error for business failures', async () => {
    writeCartId('cart-1')
    vi.mocked(getCart).mockResolvedValue(makeCart({ id: 'cart-1' }))
    vi.mocked(addCartItem).mockRejectedValue(cartError(409, 'INSUFFICIENT_STOCK'))
    const { result } = setup()

    await act(() => expect(result.current.add.mutateAsync(item)).rejects.toMatchObject({ code: 'INSUFFICIENT_STOCK' }))

    expect(createCart).not.toHaveBeenCalled()
    expect(readCartId()).toBe('cart-1')
  })
})
