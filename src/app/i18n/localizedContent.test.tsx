import { act, screen, waitFor, within } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { writeCartId } from '@/features/cart/utils/cartIdStorage'
import type { ProductDetailsResponse } from '@/features/product-details/types/productDetails'
import { i18n } from '@/shared/i18n/i18n'
import type { Language } from '@/shared/i18n/language'
import { CART_ID } from '@/test/cart'
import { ok, problem } from '@/test/fakeBackend'
import { installLocalizedStore, linenShirt, productName, TEXT } from '@/test/localizedStore'
import { renderApp } from '@/test/renderApp'

/**
 * Localized catalog content end to end through the real services and the real `httpClient`; only the transport
 * is fake (see `installLocalizedStore`), and it answers in the request's Accept-Language.
 */
const switchTo = (language: Language) => act(() => i18n.changeLanguage(language))

/** The large gallery image (thumbnails are buttons with an empty alt, so they are not `img` roles). */
const mainImage = (name: string) => screen.getByRole('img', { name })

describe('localized catalog content', () => {
  it('refetches the product in the selected language and keeps the selected color (by code)', async () => {
    const api = installLocalizedStore()
    const { user } = renderApp('/products/linen-shirt')
    expect(await screen.findByRole('heading', { level: 1, name: 'Linen Shirt' })).toBeInTheDocument()
    expect(api.languagesOf('GET /products/linen-shirt')).toEqual(['en'])

    await user.click(screen.getByRole('radio', { name: 'Light blue' }))
    expect(mainImage(TEXT.blueImageAlt.en)).toHaveAttribute('src', 'https://cdn.example.com/light-blue.jpg')

    await user.selectOptions(screen.getByRole('combobox'), 'he')

    expect(await screen.findByRole('heading', { level: 1, name: 'חולצת פשתן' })).toBeInTheDocument()
    expect(api.languagesOf('GET /products/linen-shirt').at(-1)).toBe('he')
    // Same color code, now shown with its Hebrew name; the gallery still shows that color's image.
    expect(screen.getByRole('radio', { name: 'תכלת' })).toBeChecked()
    expect(screen.getByRole('radio', { name: 'לבן' })).not.toBeChecked()
    expect(screen.getByRole('group', { name: 'צבע: תכלת' })).toBeInTheDocument()
    expect(mainImage(TEXT.blueImageAlt.he)).toHaveAttribute('src', 'https://cdn.example.com/light-blue.jpg')
    expect(screen.getByRole('link', { name: 'חזרה אל נשים' })).toHaveAttribute('href', '/categories/women')
    // Backend text may be right-to-left now: it stays direction-isolated.
    expect(within(screen.getByRole('heading', { level: 1 })).getByText('חולצת פשתן').tagName).toBe('BDI')

    await user.selectOptions(screen.getByRole('combobox'), 'ar')

    expect(await screen.findByRole('heading', { level: 1, name: 'قميص كتان' })).toBeInTheDocument()
    expect(screen.getByRole('radio', { name: 'أزرق فاتح' })).toBeChecked()
  })

  it('serves a language visited before from the cache when switching back', async () => {
    const api = installLocalizedStore()
    const { user, queryClient } = renderApp('/categories')
    expect(await screen.findByRole('heading', { level: 2, name: 'Women' })).toBeInTheDocument()

    await user.selectOptions(screen.getByRole('combobox'), 'ar')
    expect(await screen.findByRole('heading', { level: 2, name: 'نساء' })).toBeInTheDocument()
    expect(api.languagesOf('GET /categories')).toEqual(['en', 'ar'])

    await user.selectOptions(screen.getByRole('combobox'), 'en')

    expect(screen.getByRole('heading', { level: 2, name: 'Women' })).toBeInTheDocument()
    await waitFor(() => expect(queryClient.isFetching()).toBe(0))
    // Still fresh in English: no new request.
    expect(api.languagesOf('GET /categories')).toEqual(['en', 'ar'])
  })

  type HookCase = {
    hook: string
    url: string
    route: string
    text: (language: Language) => string
    withCart?: boolean
  }

  it.each<HookCase>([
    { hook: 'usePromotions', url: '/', route: 'GET /promotions', text: (l) => TEXT.promotion[l] },
    { hook: 'useFeaturedProducts', url: '/', route: 'GET /products', text: (l) => productName(2, l) },
    { hook: 'useCategory', url: '/categories/women', route: 'GET /categories/women', text: (l) => TEXT.women[l] },
    { hook: 'useProductListing', url: '/categories/women', route: 'GET /products', text: (l) => productName(2, l) },
    { hook: 'useProductFilterOptions', url: '/categories/women', route: 'GET /products/filters', text: (l) => TEXT.white[l] },
    { hook: 'useProductDetails', url: '/products/linen-shirt', route: 'GET /products/linen-shirt', text: (l) => TEXT.linenShirt[l] },
    { hook: 'useCart', url: '/cart', route: 'GET /cart', text: (l) => TEXT.linenShirt[l], withCart: true },
  ])('$hook refetches in the new language and shows the new text', async ({ url, route, text, withCart }) => {
    if (withCart) writeCartId(CART_ID)
    const api = installLocalizedStore(withCart ? { cart: [{ variantId: 'v-white-m', quantity: 1 }] } : {})
    renderApp(url)
    expect((await screen.findAllByText(text('en'))).length).toBeGreaterThan(0)

    await switchTo('he')

    expect((await screen.findAllByText(text('he'))).length).toBeGreaterThan(0)
    expect(screen.queryByText(text('en'))).not.toBeInTheDocument()
    expect(api.languagesOf(route).at(-1)).toBe('he')

    await switchTo('ar')

    expect((await screen.findAllByText(text('ar'))).length).toBeGreaterThan(0)
    expect(api.languagesOf(route).at(-1)).toBe('ar')
  })

  it('keeps the previous language on screen, without a loading state, until the new language arrives', async () => {
    const api = installLocalizedStore()
    renderApp('/products/linen-shirt')
    expect(await screen.findByRole('heading', { level: 1, name: 'Linen Shirt' })).toBeInTheDocument()
    const held = api.hold('GET /products/linen-shirt')

    await switchTo('he')

    await waitFor(() => expect(api.languagesOf('GET /products/linen-shirt')).toEqual(['en', 'he']))
    expect(screen.getByRole('heading', { level: 1, name: 'Linen Shirt' })).toBeInTheDocument()
    expect(screen.queryByText('טוען מוצר')).not.toBeInTheDocument()
    // The UI copy has already switched.
    expect(screen.getByRole('button', { name: 'הוספה לעגלה' })).toBeInTheDocument()

    held.release()

    expect(await screen.findByRole('heading', { level: 1, name: 'חולצת פשתן' })).toBeInTheDocument()
  })

  it('shows the error state when the new language fails, and Try again recovers in that language', async () => {
    let failHebrew = true
    const api = installLocalizedStore({
      routes: {
        'GET /products/linen-shirt': ({ language }) => {
          if (language === 'he' && failHebrew) {
            failHebrew = false
            return problem(500, 'HTTP_500')
          }
          return ok(linenShirt(language))
        },
      },
    })
    const { user } = renderApp('/products/linen-shirt')
    expect(await screen.findByRole('heading', { level: 1, name: 'Linen Shirt' })).toBeInTheDocument()

    await switchTo('he')

    expect(await screen.findByRole('heading', { level: 1, name: 'לא הצלחנו לטעון את המוצר' })).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'ניסיון נוסף' }))

    expect(await screen.findByRole('heading', { level: 1, name: 'חולצת פשתן' })).toBeInTheDocument()
    expect(api.languagesOf('GET /products/linen-shirt')).toEqual(['en', 'he', 'he'])
  })

  describe('color selection across a language switch', () => {
    /** The Linen Shirt with the Hebrew answer replaced by `hebrew`. */
    const productWith = (hebrew: (product: ProductDetailsResponse) => ProductDetailsResponse) => (language: Language) =>
      language === 'he' ? hebrew(linenShirt('he')) : linenShirt(language)

    it('keeps the selected color by code when two colors share a localized name', async () => {
      installLocalizedStore({
        product: productWith((product) => ({
          ...product,
          variants: product.variants.map((v) => ({ ...v, color: v.color && { ...v.color, name: 'כחול' } })),
        })),
      })
      const { user } = renderApp('/products/linen-shirt')
      await user.click(await screen.findByRole('radio', { name: 'Light blue' }))

      await switchTo('he')

      await screen.findByRole('heading', { level: 1, name: 'חולצת פשתן' })
      const [white, lightBlue] = screen.getAllByRole('radio', { name: 'כחול' })
      expect(white).not.toBeChecked()
      expect(lightBlue).toBeChecked()
      expect(lightBlue).toHaveAttribute('value', 'light-blue')
      expect(mainImage(TEXT.blueImageAlt.he)).toBeInTheDocument()
    })

    it('drops the selected color when the new response no longer offers its code', async () => {
      installLocalizedStore({
        product: productWith((product) => ({
          ...product,
          variants: [
            ...product.variants.filter((v) => v.color?.code === 'white'),
            { id: 'v-navy-m', size: 'M', color: { code: 'navy', name: 'כחול כהה', hexCode: '#1f2a44' }, available: true },
          ],
        })),
      })
      const { user } = renderApp('/products/linen-shirt')
      await user.click(await screen.findByRole('radio', { name: 'Light blue' }))

      await switchTo('he')

      await screen.findByRole('heading', { level: 1, name: 'חולצת פשתן' })
      const colors = screen.getByRole('group', { name: 'צבע' })
      expect(within(colors).getAllByRole('radio').every((radio) => !(radio as HTMLInputElement).checked)).toBe(true)
      expect(within(colors).queryByRole('radio', { name: 'תכלת' })).not.toBeInTheDocument()
    })

    it('keeps the selected size, so the exact variant stays selected', async () => {
      installLocalizedStore()
      const { user } = renderApp('/products/linen-shirt')
      await user.click(await screen.findByRole('radio', { name: 'Light blue' }))
      await user.click(screen.getByRole('radio', { name: 'M' }))

      await switchTo('he')

      await screen.findByRole('heading', { level: 1, name: 'חולצת פשתן' })
      expect(screen.getByRole('radio', { name: 'תכלת' })).toBeChecked()
      expect(screen.getByRole('radio', { name: 'M' })).toBeChecked()
      expect(screen.getByRole('group', { name: 'מידה: M' })).toBeInTheDocument()
      expect(screen.getByRole('button', { name: 'הוספה לעגלה' })).toBeEnabled()
    })
  })
})
