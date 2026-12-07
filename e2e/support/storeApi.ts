import type { Page, Request, Route } from '@playwright/test'
import type { Language } from './languages'
import { json as sendJson } from './mockApi'

type Money = { amount: string; currency: 'ILS' }

type Color = { code: string; name: string; hexCode: string | null }

type Variant = { id: string; size: string | null; color: Color | null; available: boolean }

type ProductDetails = {
  id: string
  slug: string
  name: string
  description: string | null
  brand: string | null
  images: { url: string; alt: string; color: string | null }[]
  price: Money | null
  salePrice: Money | null
  category: { slug: string; name: string }
  variants: Variant[]
}

type CartLine = { variantId: string; quantity: number }

export const CART_ID = '3f0c6a2e-8d1b-4a57-9e0f-2b7c1d4e5a60'
export const CART_ID_STORAGE_KEY = 'clothing-store.cartId'
export const MAX_ITEM_QUANTITY = 10
export const PAGE_SIZE = 20
export const WOMEN_PRODUCT_COUNT = 25

export const LONG_CATEGORY_NAME = 'Sustainable Outerwear, Knitwear and Seasonal Layering Essentials Collection'
export const LONG_PRODUCT_NAME = 'Organic Cotton Relaxed-Fit Oversized Long-Sleeve Button-Down Oxford Shirt With Contrast Stitching'
export const UNBROKEN_PRODUCT_NAME = 'SuperLongUnbrokenProductNameWithoutAnySpacesThatMustWrapInsideItsCard'

const ils = (amount: string): Money => ({ amount, currency: 'ILS' })

type Localized = Record<Language, string>

/**
 * Catalog text the mock backend translates, like the real one does per `Accept-Language`. Other names (the long
 * ones) have no translation and come back in English, as the backend's fallback does.
 */
export const CATALOG_TEXT = {
  women: { en: 'Women', he: 'נשים', ar: 'نساء' },
  linenShirt: { en: 'Linen Shirt', he: 'חולצת פשתן', ar: 'قميص كتان' },
  navy: { en: 'Navy', he: 'כחול כהה', ar: 'كحلي' },
  white: { en: 'White', he: 'לבן', ar: 'أبيض' },
} satisfies Record<string, Localized>

const TRANSLATIONS = new Map<string, Localized>(Object.values(CATALOG_TEXT).map((text) => [text.en, text]))

/** The request's content language: a supported `Accept-Language`, otherwise English (the backend default). */
export function contentLanguageOf(request: Request): Language {
  const primary = (request.headers()['accept-language'] ?? '').split(',')[0]?.trim().toLowerCase().split('-')[0]
  return primary === 'he' || primary === 'ar' ? primary : 'en'
}

const TEXT_KEYS = new Set(['name', 'productName'])

/** Deep copy of a response body with every catalog text (`name`, `productName`) in `language`; codes and slugs are kept. */
function localize(value: unknown, language: Language): unknown {
  if (Array.isArray(value)) return value.map((item) => localize(item, language))
  if (value === null || typeof value !== 'object') return value
  return Object.fromEntries(
    Object.entries(value).map(([key, item]) => [
      key,
      typeof item === 'string' && TEXT_KEYS.has(key) ? (TRANSLATIONS.get(item)?.[language] ?? item) : localize(item, language),
    ]),
  )
}

export const categories = [
  { id: 'c1', slug: 'women', name: CATALOG_TEXT.women.en, description: 'Dresses, tops and more', imageUrl: null, displayOrder: 1 },
  { id: 'c2', slug: 'outerwear', name: LONG_CATEGORY_NAME, description: 'Coats, jackets and knitwear for every season of the year', imageUrl: null, displayOrder: 2 },
]

const card = (id: string, slug: string, name: string, price: Money, salePrice: Money | null = null) => ({
  id,
  slug,
  name,
  primaryImage: null,
  price,
  salePrice,
})

const womenProducts = [
  card('p-1', 'linen-shirt', CATALOG_TEXT.linenShirt.en, ils('149.90')),
  card('p-2', 'oxford-shirt', LONG_PRODUCT_NAME, ils('219.00')),
  card('p-3', 'wool-coat', 'Wool Coat', ils('1249.90'), ils('999.00')),
  card('p-4', 'unbroken', UNBROKEN_PRODUCT_NAME, ils('89.90')),
  ...Array.from({ length: WOMEN_PRODUCT_COUNT - 4 }, (_, i) => card(`p-${i + 5}`, `product-${i + 5}`, `Product ${i + 5}`, ils('50.00'))),
]

const NAVY: Color = { code: 'navy', name: CATALOG_TEXT.navy.en, hexCode: '#1f2a44' }
const WHITE: Color = { code: 'white', name: CATALOG_TEXT.white.en, hexCode: '#ffffff' }

const variants: Variant[] = [
  { id: 'v-navy-s', size: 'S', color: NAVY, available: true },
  { id: 'v-navy-m', size: 'M', color: NAVY, available: true },
  { id: 'v-navy-l', size: 'L', color: NAVY, available: false },
  { id: 'v-white-s', size: 'S', color: WHITE, available: true },
  { id: 'v-white-m', size: 'M', color: WHITE, available: true },
  { id: 'v-white-l', size: 'L', color: WHITE, available: true },
]

const details = (product: (typeof womenProducts)[number], description: string): ProductDetails => ({
  id: product.id,
  slug: product.slug,
  name: product.name,
  description,
  brand: 'Atelier North',
  images: [],
  price: product.price,
  salePrice: product.salePrice,
  category: { slug: 'women', name: CATALOG_TEXT.women.en },
  variants: variants.map((variant) => ({ ...variant, id: `${product.slug}-${variant.id}` })),
})

const productDetails: Record<string, ProductDetails> = Object.fromEntries(
  womenProducts.slice(0, 4).map((product) => [
    product.slug,
    details(product, 'A breathable everyday piece made from natural fibres. Machine washable at 30 degrees.'),
  ]),
)

const variantIndex = new Map(
  Object.values(productDetails).flatMap((product) => product.variants.map((variant) => [variant.id, { product, variant }] as const)),
)

const notFound = (route: Route, code: string) => sendJson(route, { status: 404, code, detail: code }, 404)

const toMoney = (value: number): Money => ils(value.toFixed(2))

/** A request as received by the mock backend, with the content language it asked for. */
export type ReceivedRequest = { method: string; path: string; acceptLanguage: string | null }

export type StoreApi = {
  cartLines: () => CartLine[]
  /** The cart as `GET /cart` returns it now (English names). */
  cart: () => Record<string, unknown> & { items: Record<string, unknown>[]; subtotal: Money }
  requests: string[]
  received: ReceivedRequest[]
}

type StoreApiOptions = {
  cart?: CartLine[]
  /** Answers in this language whatever the request asks for (e.g. Hebrew text inside the English UI). */
  contentLanguage?: Language
}

export async function mockStoreApi(page: Page, { cart = [], contentLanguage }: StoreApiOptions = {}): Promise<StoreApi> {
  let lines: CartLine[] = cart.map((line) => ({ ...line }))
  let cartExists = cart.length > 0
  const requests: string[] = []
  const received: ReceivedRequest[] = []

  const cartResponse = () => {
    const items = lines.map(({ variantId, quantity }) => {
      const { product, variant } = variantIndex.get(variantId)!
      const unit = Number((product.salePrice ?? product.price)!.amount)
      return {
        variantId,
        productId: product.id,
        productSlug: product.slug,
        productName: product.name,
        image: null,
        size: variant.size,
        color: variant.color,
        quantity,
        unitPrice: toMoney(unit),
        originalPrice: product.salePrice ? product.price : null,
        lineTotal: toMoney(unit * quantity),
        status: 'AVAILABLE',
        priceChanged: false,
      }
    })
    const subtotal = items.reduce((sum, item) => sum + Number(item.lineTotal.amount), 0)
    return {
      id: CART_ID,
      items,
      itemCount: lines.reduce((sum, line) => sum + line.quantity, 0),
      subtotal: toMoney(subtotal),
      maxItemQuantity: MAX_ITEM_QUANTITY,
    }
  }

  await page.route('**/api/v1/**', async (route) => {
    const request = route.request()
    const method = request.method()
    if (method === 'OPTIONS') {
      return route.fulfill({
        status: 204,
        headers: {
          'access-control-allow-origin': '*',
          'access-control-allow-headers': '*',
          'access-control-allow-methods': 'GET, POST, PATCH, DELETE, OPTIONS',
        },
      })
    }
    const url = new URL(request.url())
    const path = url.pathname.replace(/^.*\/api\/v1/, '')
    requests.push(`${method} ${path}${url.search}`)
    received.push({ method, path, acceptLanguage: request.headers()['accept-language'] ?? null })
    const language = contentLanguage ?? contentLanguageOf(request)
    // Every answer is in the requested language (English when missing or unsupported), like the real backend.
    const json = (target: Route, body: unknown[] | Record<string, unknown>, status?: number) =>
      sendJson(target, localize(body, language) as typeof body, status, language)

    if (method === 'GET' && path === '/promotions') return json(route, [])
    if (method === 'GET' && path === '/categories') return json(route, categories)

    const categoryMatch = path.match(/^\/categories\/([^/]+)$/)
    if (method === 'GET' && categoryMatch) {
      const category = categories.find((c) => c.slug === decodeURIComponent(categoryMatch[1]!))
      return category ? json(route, category) : notFound(route, 'CATEGORY_NOT_FOUND')
    }

    if (method === 'GET' && path === '/products') {
      const pageIndex = Number(url.searchParams.get('page') ?? 0)
      const size = Number(url.searchParams.get('size') ?? PAGE_SIZE)
      const category = url.searchParams.get('category')
      const all = category === null || category === 'women' ? womenProducts : []
      const source = url.searchParams.get('featured') === 'true' ? all.slice(0, 4) : all
      return json(route, {
        items: source.slice(pageIndex * size, pageIndex * size + size),
        page: pageIndex,
        size,
        totalItems: source.length,
        totalPages: Math.ceil(source.length / size),
      })
    }

    const productMatch = path.match(/^\/products\/([^/]+)$/)
    if (method === 'GET' && productMatch) {
      const product = productDetails[decodeURIComponent(productMatch[1]!)]
      return product ? json(route, product) : notFound(route, 'PRODUCT_NOT_FOUND')
    }

    if (path === '/cart' && method === 'POST') {
      cartExists = true
      lines = []
      return json(route, cartResponse(), 201)
    }

    if (path.startsWith('/cart')) {
      if (!cartExists || request.headers()['x-cart-id'] !== CART_ID) return notFound(route, 'CART_NOT_FOUND')
      if (path === '/cart' && method === 'GET') return json(route, cartResponse())

      const body = (request.postDataJSON() ?? {}) as { variantId?: string; quantity?: number }
      if (path === '/cart/items' && method === 'POST') {
        const existing = lines.find((line) => line.variantId === body.variantId)
        if (existing) existing.quantity += body.quantity ?? 1
        else lines.push({ variantId: body.variantId!, quantity: body.quantity ?? 1 })
        return json(route, cartResponse())
      }

      const itemMatch = path.match(/^\/cart\/items\/([^/]+)$/)
      const variantId = itemMatch ? decodeURIComponent(itemMatch[1]!) : null
      const line = lines.find((l) => l.variantId === variantId)
      if (!line) return notFound(route, 'CART_ITEM_NOT_FOUND')
      if (method === 'PATCH') {
        line.quantity = body.quantity!
        return json(route, cartResponse())
      }
      if (method === 'DELETE') {
        lines = lines.filter((l) => l !== line)
        return json(route, cartResponse())
      }
    }

    return json(route, { status: 404, code: 'NOT_MOCKED', detail: `No mock for ${method} ${path}` }, 404)
  })

  return { cartLines: () => lines.map((line) => ({ ...line })), cart: cartResponse, requests, received }
}

export async function seedCartId(page: Page): Promise<void> {
  await page.addInitScript(
    ([key, id]) => {
      if (!window.localStorage.getItem(key)) window.localStorage.setItem(key, id)
    },
    [CART_ID_STORAGE_KEY, CART_ID] as const,
  )
}

export const linenShirtVariant = (variantId: string) => `linen-shirt-${variantId}`
