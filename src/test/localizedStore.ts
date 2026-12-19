import type { CartItem, CartResponse } from '@/features/cart'
import type { CategoryResponse } from '@/features/categories'
import type { ProductCardResponse } from '@/features/catalog'
import type { PromotionResponse } from '@/features/home/types/promotion'
import type { ProductColor, ProductDetailsResponse, ProductVariant } from '@/features/product-details/types/productDetails'
import type { Language } from '@/shared/i18n/language'
import { CART_ID } from './cart'
import { installFakeBackend, ok, problem, type Handler, type Localized } from './fakeBackend'
import { ils } from './fixtures'

/** Backend catalog text per language, as the localized backend returns it for `Accept-Language`. */
export const TEXT = {
  women: { en: 'Women', he: 'נשים', ar: 'نساء' },
  linenShirt: { en: 'Linen Shirt', he: 'חולצת פשתן', ar: 'قميص كتان' },
  white: { en: 'White', he: 'לבן', ar: 'أبيض' },
  lightBlue: { en: 'Light blue', he: 'תכלת', ar: 'أزرق فاتح' },
  blueImageAlt: { en: 'Linen shirt in light blue', he: 'חולצת פשתן בתכלת', ar: 'قميص كتان أزرق فاتح' },
  whiteImageAlt: { en: 'Linen shirt in white', he: 'חולצת פשתן בלבן', ar: 'قميص كتان أبيض' },
  promotion: { en: 'Summer sale', he: 'מבצע קיץ', ar: 'تخفيضات الصيف' },
} satisfies Record<string, Localized>

/** Name of the n-th listed product (`Product 3`, `מוצר 3`, `منتج 3`). */
export const productName = (n: number, language: Language) =>
  ({ en: `Product ${n}`, he: `מוצר ${n}`, ar: `منتج ${n}` })[language]

export const LISTED_PRODUCTS = 25

const women = (language: Language): CategoryResponse => ({
  id: 'cat-1',
  slug: 'women',
  name: TEXT.women[language],
  description: null,
  imageUrl: null,
  displayOrder: 1,
})

const card = (n: number, language: Language): ProductCardResponse =>
  n === 1
    ? { id: 'p-1', slug: 'linen-shirt', name: TEXT.linenShirt[language], primaryImage: null, price: ils('149.90'), salePrice: null }
    : { id: `p-${n}`, slug: `product-${n}`, name: productName(n, language), primaryImage: null, price: ils('50.00'), salePrice: null }

const promotion = (language: Language): PromotionResponse => ({
  id: 'promo-1',
  title: TEXT.promotion[language],
  subtitle: null,
  imageUrl: 'https://cdn.example.com/promo.jpg',
  imageAlt: TEXT.promotion[language],
  ctaLabel: null,
  ctaUrl: null,
})

const colorOf = (code: 'white' | 'light-blue', language: Language): ProductColor =>
  code === 'white'
    ? { code, name: TEXT.white[language], hexCode: '#ffffff' }
    : { code, name: TEXT.lightBlue[language], hexCode: '#add8e6' }

/** The Linen Shirt variants: white and light blue, each in S and M. */
export const linenShirtVariants = (language: Language): ProductVariant[] =>
  (['white', 'light-blue'] as const).flatMap((code) =>
    ['S', 'M'].map((size) => ({ id: `v-${code}-${size.toLowerCase()}`, size, color: colorOf(code, language), available: true })),
  )

export const linenShirt = (language: Language): ProductDetailsResponse => ({
  id: 'p-1',
  slug: 'linen-shirt',
  name: TEXT.linenShirt[language],
  description: null,
  brand: null,
  images: [
    { url: 'https://cdn.example.com/white.jpg', alt: TEXT.whiteImageAlt[language], color: 'white' },
    { url: 'https://cdn.example.com/light-blue.jpg', alt: TEXT.blueImageAlt[language], color: 'light-blue' },
  ],
  price: ils('149.90'),
  salePrice: null,
  category: { slug: 'women', name: TEXT.women[language] },
  variants: linenShirtVariants(language),
})

type Line = { variantId: string; quantity: number }

type StoreOptions = {
  /** Existing server cart (its id is `CART_ID`); without it the first add creates the cart. */
  cart?: Line[]
  /** Replaces the product details answer, e.g. to change the variants per language. */
  product?: (language: Language) => ProductDetailsResponse
  /** Extra or overriding routes. */
  routes?: Record<string, Handler>
}

/**
 * The fake localized store backend (categories, products, promotions and a stateful cart), answering every
 * request in its Accept-Language. Install it inside a test; it is removed when the test finishes.
 */
export function installLocalizedStore({ cart, product = linenShirt, routes = {} }: StoreOptions = {}) {
  let lines: Line[] = cart ? cart.map((line) => ({ ...line })) : []
  let cartExists = cart !== undefined

  const cartIn = (language: Language): CartResponse => {
    const variants = product(language).variants
    const items = lines.map(({ variantId, quantity }): CartItem => {
      const variant = variants.find((v) => v.id === variantId)
      return {
        variantId,
        productId: 'p-1',
        productSlug: 'linen-shirt',
        productName: TEXT.linenShirt[language],
        image: null,
        size: variant?.size ?? null,
        color: variant?.color ?? null,
        quantity,
        unitPrice: ils('149.90'),
        originalPrice: null,
        lineTotal: ils((149.9 * quantity).toFixed(2)),
        status: 'AVAILABLE',
        priceChanged: false,
      }
    })
    return {
      id: CART_ID,
      items,
      itemCount: lines.reduce((sum, line) => sum + line.quantity, 0),
      subtotal: ils(items.reduce((sum, item) => sum + Number(item.lineTotal?.amount ?? 0), 0).toFixed(2)),
      maxItemQuantity: 10,
    }
  }

  const withCart =
    (handler: Handler): Handler =>
    (context) =>
      cartExists && context.request.cartId === CART_ID ? handler(context) : problem(404, 'CART_NOT_FOUND')

  const lineRoutes = Object.fromEntries(
    linenShirtVariants('en').flatMap(({ id }) => [
      [
        `PATCH /cart/items/${id}`,
        withCart(({ language, request }) => {
          const line = lines.find((l) => l.variantId === id)
          if (line) line.quantity = (request.body as { quantity: number }).quantity
          return ok(cartIn(language))
        }),
      ],
      [
        `DELETE /cart/items/${id}`,
        withCart(({ language }) => {
          lines = lines.filter((l) => l.variantId !== id)
          return ok(cartIn(language))
        }),
      ],
    ]),
  ) as Record<string, Handler>

  return installFakeBackend({
    'GET /categories': ({ language }) => ok([women(language)]),
    'GET /categories/women': ({ language }) => ok(women(language)),
    'GET /promotions': ({ language }) => ok([promotion(language)]),
    'GET /products': ({ language, request }) => {
      const page = Number(request.params?.page ?? 0)
      const size = Number(request.params?.size ?? 20)
      const total = request.params?.featured ? 4 : LISTED_PRODUCTS
      const items = Array.from({ length: total }, (_, i) => card(i + 1, language)).slice(page * size, page * size + size)
      return ok({ items, page, size, totalItems: total, totalPages: Math.ceil(total / size) })
    },
    'GET /products/filters': ({ language }) =>
      ok({
        sizes: ['S', 'M'],
        colors: [colorOf('white', language), colorOf('light-blue', language)],
        priceRange: { min: ils('50.00'), max: ils('149.90') },
      }),
    'GET /products/linen-shirt': ({ language }) => ok(product(language)),
    'POST /cart': ({ language }) => {
      cartExists = true
      lines = []
      return { status: 201, body: cartIn(language) }
    },
    'GET /cart': withCart(({ language }) => ok(cartIn(language))),
    'POST /cart/items': withCart(({ language, request }) => {
      const { variantId, quantity } = request.body as Line
      const existing = lines.find((line) => line.variantId === variantId)
      if (existing) existing.quantity += quantity
      else lines.push({ variantId, quantity })
      return ok(cartIn(language))
    }),
    ...lineRoutes,
    ...routes,
  })
}
