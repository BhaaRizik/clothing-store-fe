import { act, screen, waitFor, within } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { i18n } from '@/shared/i18n/i18n'
import type { Language } from '@/shared/i18n/language'
import { installLocalizedStore, LISTED_PRODUCTS, productName, TEXT } from '@/test/localizedStore'
import { renderApp } from '@/test/renderApp'

const switchTo = (language: Language) => act(() => i18n.changeLanguage(language))

const HEBREW = /[֐-׿]/

/** The names of the product cards currently listed. */
const cardNames = () =>
  within(screen.getByRole('main'))
    .getAllByRole('article')
    .map((card) => within(card).getByRole('link').textContent ?? '')

const allIn = (language: 'he' | 'en') => (names: string[]) =>
  names.length > 0 && names.every((name) => (language === 'he' ? HEBREW.test(name) : !HEBREW.test(name)))

describe('category listing ("Load more") across a language switch', () => {
  it('restarts at the first page in the new language, never mixing languages, and keeps each language cached', async () => {
    await switchTo('he')
    const api = installLocalizedStore()
    const { user, queryClient } = renderApp('/categories/women')
    expect(await screen.findByRole('link', { name: productName(2, 'he') })).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'הצגת עוד' }))
    expect(await screen.findByRole('link', { name: productName(21, 'he') })).toBeInTheDocument()
    expect(cardNames()).toHaveLength(LISTED_PRODUCTS)
    expect(allIn('he')(cardNames())).toBe(true)
    const productRequests = () => api.requestsTo('GET /products')
    expect(productRequests().map((r) => [r.params?.page, r.acceptLanguage])).toEqual([
      [0, 'he'],
      [1, 'he'],
    ])

    const held = api.hold('GET /products')
    await switchTo('en')

    // While English loads, the Hebrew pages stay as they are: not a mix of languages.
    await waitFor(() => expect(productRequests()).toHaveLength(3))
    expect(cardNames()).toHaveLength(LISTED_PRODUCTS)
    expect(allIn('he')(cardNames())).toBe(true)
    held.release()

    expect(await screen.findByRole('link', { name: TEXT.linenShirt.en })).toBeInTheDocument()
    expect(cardNames()).toHaveLength(20)
    expect(allIn('en')(cardNames())).toBe(true)
    expect(productRequests().at(-1)).toMatchObject({ params: { page: 0 }, acceptLanguage: 'en' })

    await user.click(screen.getByRole('button', { name: 'Load more' }))

    expect(await screen.findByRole('link', { name: productName(21, 'en') })).toBeInTheDocument()
    expect(productRequests().at(-1)).toMatchObject({ params: { page: 1 }, acceptLanguage: 'en' })
    expect(cardNames()).toHaveLength(LISTED_PRODUCTS)
    expect(allIn('en')(cardNames())).toBe(true)

    await switchTo('he')

    // Both Hebrew pages come from the cache: no new request.
    expect(screen.getByRole('link', { name: productName(21, 'he') })).toBeInTheDocument()
    expect(allIn('he')(cardNames())).toBe(true)
    await waitFor(() => expect(queryClient.isFetching()).toBe(0))
    expect(productRequests()).toHaveLength(4)
  })
})
