# Clothing Store — Frontend

Customer-facing storefront for the Clothing Store (React + TypeScript + Vite). The backend lives in the separate `clothing-store-be` repository.

## Stack
React 19 · TypeScript · Vite · React Router 7 (data mode) · styled-components · TanStack Query · Axios · i18next + react-i18next · Vitest + React Testing Library · Playwright · oxlint.

## Getting started
Requires Node `^20.19.0` or `>=22.12.0`.

```bash
npm install
npm run dev        # http://localhost:5173
```

### Environment
| Variable | Description |
|---|---|
| `VITE_API_BASE_URL` | Backend origin (without `/api/v1`). Set in `.env.development` / `.env.production`. |

`VITE_*` values are bundled into the public JavaScript — never put secrets in them.

## Scripts
| Command | Description |
|---|---|
| `npm run dev` | Start the dev server |
| `npm run build` | Type-check (`tsc -b`) and build to `dist/` |
| `npm run lint` | Lint with oxlint |
| `npm test` | Run unit/component tests once (`vitest run`) |
| `npm run test:watch` | Run tests in watch mode |
| `npm run e2e` | Run the Playwright browser tests (starts the Vite dev server itself) |
| `npm run preview` | Preview the production build |

## Routes
| Path | Page |
|---|---|
| `/` | Storefront homepage: promotions, category highlights, featured products |
| `/categories` | Category list |
| `/categories/:slug` | Product listing for a category ("Load more" pagination, 20 per page) with price, size and color filters and price sort |
| `/products` | Product search and discovery: `?q` (from the header search box), `category`, `minPrice`, `maxPrice`, repeated `sizes` and `colors`, `sort=newest\|price_asc\|price_desc`. All criteria live in the URL (shareable, back/forward); invalid values are ignored |
| `/products/:slug` | Product details: variant selection, quantity and "Add to cart". A product with no variants left shows "Currently unavailable" without add to cart; one whose variants are all out of stock shows "Out of stock" and a disabled add to cart |
| `/cart` | Shopping cart: lines, quantity update, remove, backend subtotal, "Proceed to checkout" |
| `/checkout` | Checkout: contact, delivery/pickup, address (delivery only), backend quote, start payment |
| `/checkout/mock-payment/:providerPaymentId` | Simulated payment provider page (only while the backend uses its mock provider; no card fields) |
| `/checkout/result/:paymentId` | Where the provider returns the customer: polls the backend's payment status |
| `/orders/:orderNumber` | Order confirmation (only in the tab that placed the order) |
| `/admin/categories` | Admin (signed in): categories with status and product counts; create, edit, activate/deactivate (no delete). Deactivating a category that still has active products is refused (409 `CATEGORY_HAS_ACTIVE_PRODUCTS`) |
| `/admin/products` | Admin: product list with `?q` (search text), `categoryId`, `active=true\|false` and `page` in the URL; links to each product |
| `/admin/products/new` | Admin: create a product (names/descriptions per language, category, brand, prices, featured). It is created inactive and opens its own page |
| `/admin/products/:id` | Admin: product status (activation is refused with 409 `PRODUCT_NOT_ACTIVATABLE` while its category is inactive or it has no active variant), a details form with image URL rows (alt text per language, optional variant color, preview; no upload), and variants (SKU, size from XS–XXL or 35–47 or one size, color code/names/swatch): add, edit, activate/deactivate (no delete). 409 `VARIANT_ALREADY_EXISTS` / `SKU_EXISTS` are shown on their field. Per-variant stock editor: sends `expectedStockQuantity` (the stock shown); on 409 `STOCK_CONFLICT` the product is reloaded and the field is refilled with `currentStockQuantity` |
| `*` | Not found |

## Project structure (feature-first)
```text
src/
  app/          providers (QueryClient, theme), router, layout shell, app-level pages
  shared/       api (Axios client, ApiError), theme tokens, generic components, utils, types
  features/
    categories/       category list + category API/hooks
    catalog/          category product listing, ProductCard
    product-details/  product details page (uses the cart feature's public API for add to cart)
    cart/             cart API/hooks, header CartLink, QuantityStepper, cart page
    checkout/         checkout page and form (RHF + Zod), quote, payment start, mock provider page, payment result
    orders/           order confirmation page, order access token
  test/         Vitest setup and test helpers
```
- Each feature exposes its public API through `index.ts`; other code must not import a feature's internals.
- `shared/` contains only generic, feature-agnostic code.
- Import alias: `@/` → `src/`.
- Route entries imported only lazily by the router: `features/catalog/pages.ts`, `features/cart/pages.ts`, `features/checkout/routes.ts`, `features/orders/pages.ts`.
- Exception: `features/cart/pages.ts` is the cart's route entry, imported only lazily by the router, so the always-loaded header (`CartLink` from `features/cart/index.ts`) doesn't pull the cart page into the main chunk.

## API
All requests go through `src/shared/api/httpClient.ts` (`${VITE_API_BASE_URL}/api/v1`). Errors (`application/problem+json`) are normalized to `ApiError { status, code, message, fieldErrors }`. The backend is authoritative for prices and which items are active; the frontend only displays them.

Every request carries `Accept-Language: <he|en|ar>`. Feature services take the language explicitly (`contentLanguageHeaders(language)` from `src/shared/api/contentLanguage.ts`): query functions pass the language from their own query key (its last element), and a cart mutation decides its language once when it starts (`inOperationLanguage` in `src/features/cart/hooks/cartCache.ts`) and uses it for all of its requests (e.g. `POST /cart` then `POST /cart/items`) and for the cache key of the response. The `httpClient` interceptor only fills in the current UI language when a request has no Accept-Language yet. The backend answers catalog text in that language (English when missing or unsupported) and sends `Content-Language` and `Vary: Accept-Language`; response shapes don't change.

### Cart
The guest cart id (server-generated) is kept in `localStorage` under `clothing-store.cartId` (in-memory fallback when storage is blocked) and sent as the `X-Cart-Id` header. Without an id no cart request is made; the first "Add to cart" creates the cart (`POST /cart`). An unknown/expired id (`CART_NOT_FOUND`) is dropped and treated as an empty cart (on add, a new cart is created and the add retried once). Mutations write the returned `CartResponse` into the query cache under the language the operation was sent in, cancel in-flight refetches of that cart in every language, and mark its other languages stale; quantities, line totals and the subtotal are always the server's values.

### Checkout and payment
The frontend is payment-provider agnostic. `POST /checkout/payments` (with the quoted total as `expectedTotal`) returns a `redirectUrl`: a same-origin URL is followed with client navigation, any other http(s) URL with `window.location.assign` (a real provider's hosted page); other schemes are refused. The provider sends the customer back to `/checkout/result/:paymentId`, which never trusts the redirect: it polls `GET /checkout/payments/{id}` (every 1.5 s, up to 60 s, then "still processing" with a manual re-check). Only `SUCCEEDED` opens the order, clears the stored cart id and the cart cache (`clearCompletedCart` from the cart feature). The payment's access token (`X-Checkout-Token`) and the order's access token (`X-Order-Token`) are kept in `sessionStorage` per payment id / order number (`clothing-store.paymentToken.*`, `clothing-store.orderToken.*`), so they live only for the tab. `CHECKOUT_TOTAL_CHANGED` / `CHECKOUT_ITEMS_UNAVAILABLE` reload the quote and ask the customer to review it; `VALIDATION_ERROR` field errors (`contact.email`, `address.city`, …) are shown on the fields.

## Languages and RTL
The UI is available in **Hebrew** (`he`, right-to-left, default), **English** (`en`, left-to-right, source language) and **Arabic** (`ar`, right-to-left, Western digits).

- **Choosing the language**: the header language switcher. The explicit choice is stored in `localStorage` (`clothing-store.language`) and always wins. Without a stored choice the first supported entry of the browser's `navigator.languages` is used; otherwise Hebrew. The URL does not change.
- **Switching** is immediate (no reload): text, page titles and `<html lang dir>` update; the route and the cart are kept.
- **Catalog content from the backend** comes in the UI language: category and product names/descriptions, image alt text, color names, promotion title/subtitle/image alt/CTA label, and cart product/color names (via `Accept-Language`, see [API](#api)). It is shown as delivered (untranslated values fall back to English on the server) and is direction-isolated with `<bdi>` / `dir="auto"`, since it may be Hebrew, Arabic or English. Sizes and backend validation messages are shown as delivered. `sort=name` sorts by the localized name on the server.
- **Caching per language**: every catalog, product, promotion and cart query key ends with the content language (`categoryKeys`, `catalogKeys`, `productDetailsKeys`, `homeKeys`, `cartKeys`). A switch fetches the new language while the previous language's content stays on screen (`keepAcrossLanguageSwitch` in `src/shared/i18n/localizedQuery.ts`); switching back is served from the cache (refetched only when stale). Invalidate a cart in every language with the language-agnostic prefix `cartKeys.byId(cartId)`.
- **Colors** carry a stable `code` (e.g. `light-blue`) and a localized `name`. Variant selection, image filtering (an image's `color` is the code) and the gallery key use the code, so the selected color stays selected after a language switch; only `name` is displayed (and is the radio's accessible name).
- **Formatting**: prices use the API currency with the locale of the UI language (`he-IL`, `en-IL`, `ar-IL-u-nu-latn`); counts and quantities use the same locale (`{{value, number}}` in translations, `useLocaleFormat()` in components).
- **Styling**: use CSS logical properties (`margin-inline-start`, `padding-inline`, `inset-inline-start`, `border-inline-start`, `text-align: start`), never `left`/`right`, so layouts mirror automatically in RTL. Mirror only direction-dependent icons (arrows/chevrons); product images and non-directional icons are never mirrored.

### Translations
- Shared strings (layout, header/footer, generic states, error copy, prices) are in the `common` namespace: `src/shared/i18n/locales/{en,he,ar}.json`.
- Each feature owns its namespace: `src/features/<feature>/i18n/{en,he,ar}.json`, exposed by `src/features/<feature>/i18n/index.ts` (like `cart/pages.ts`, a separate entry so translations don't pull a feature's pages into the main bundle).
- All namespaces are registered in `src/app/i18n/resources.ts`; keys are typed from the English files (`src/app/i18n/i18next.d.ts`), so an unknown key is a type error.

**Add a string**: add the key to the feature's `en.json`, then the same key to `he.json` and `ar.json`, and use `const { t } = useTranslation('<namespace>')` → `t('key')`. For counts use i18next plurals (`key_one`, `key_other` in English; Hebrew `one`/`two`/`other`; Arabic `zero`/`one`/`two`/`few`/`many`/`other`) and call `t('key', { count })`. To isolate backend text inside a sentence use `<Trans>` with a `<bdi />` component.

**Add a namespace**: create `i18n/{en,he,ar}.json` and `i18n/index.ts` in the feature and register it in `namespaces` in `src/app/i18n/resources.ts`.

`src/app/i18n/resources.test.ts` fails when a language misses a key or plural form, has a stale key, an empty string, or different variables/markup than English. A key missing at runtime falls back to English and never shows the raw key.

## Testing
Tests live next to the code (`*.test.ts(x)`), run in jsdom, and mock the feature API modules with `vi.mock` — no real network calls. The test setup initialises i18n in English; tests for Hebrew/Arabic switch the language explicitly (it is reset after each test).

### End-to-end (Playwright)
Browser tests live in `e2e/**/*.spec.ts` (type-checked via `tsconfig.e2e.json`).

```bash
npx playwright install chromium   # once
npm run e2e                       # starts the Vite dev server on 127.0.0.1:4317 (override with E2E_PORT)
```

- Chromium only; every spec runs in three projects: `mobile-360`, `tablet-768`, `desktop-1280` (`npx playwright test --project=mobile-360`).
- The backend is **not** needed: mock all API calls with `mockApi(page, { '/categories': [...] })` from `e2e/support/mockApi.ts` (intercepts `**/api/v1/**`, adds CORS headers, answers unmocked calls with a 404).
- `mockCheckoutApi(page, store)` (`e2e/support/checkoutApi.ts`) adds checkout, the mock payment provider and orders on top of `mockStoreApi` (unmatched requests fall back to it); see `e2e/checkout-payment.spec.ts`.
- `mockStoreApi` (`e2e/support/storeApi.ts`) answers in the request's `Accept-Language` for the names in `CATALOG_TEXT` (the `Women` category, `Linen Shirt`, the `Navy`/`White` colors); other names stay English, like the backend fallback. `api.received` records each request's `Accept-Language`; `contentLanguage` forces the answer language (mixed-direction tests). Vitest transport tests use `installLocalizedStore()` (`src/test/localizedStore.ts`, on top of `src/test/fakeBackend.ts`): a fake adapter on the real `httpClient` that answers per Accept-Language and can hold a response (`hold('GET /cart').release()`) to switch the language mid-request.
- The default browser locale is `he-IL`; use `test.use({ locale: 'en-US' })` or set `localStorage['clothing-store.language']` with `page.addInitScript` for other languages.
- Reports: `test-results/` and `playwright-report/` (git-ignored).
