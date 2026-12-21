import type { Resource } from 'i18next'
import { accountTranslations } from '@/features/account/i18n'
import { adminTranslations } from '@/features/admin/i18n'
import { adminOrdersTranslations } from '@/features/admin-orders/i18n'
import { adminCatalogTranslations } from '@/features/admin-catalog/i18n'
import { authTranslations } from '@/features/auth/i18n'
import { cartTranslations } from '@/features/cart/i18n'
import { checkoutTranslations } from '@/features/checkout/i18n'
import { catalogTranslations } from '@/features/catalog/i18n'
import { categoriesTranslations } from '@/features/categories/i18n'
import { homeTranslations } from '@/features/home/i18n'
import { ordersTranslations } from '@/features/orders/i18n'
import { productDetailsTranslations } from '@/features/product-details/i18n'
import { SUPPORTED_LANGUAGES, type Language } from '@/shared/i18n/language'
import { commonTranslations } from '@/shared/i18n/locales'

type Translations = Record<Language, Record<string, unknown>>

/** Every namespace with its translations per language. English is the source; he and ar must have the same keys. */
export const namespaces = {
  common: commonTranslations,
  home: homeTranslations,
  categories: categoriesTranslations,
  catalog: catalogTranslations,
  productDetails: productDetailsTranslations,
  cart: cartTranslations,
  checkout: checkoutTranslations,
  orders: ordersTranslations,
  auth: authTranslations,
  account: accountTranslations,
  admin: adminTranslations,
  adminOrders: adminOrdersTranslations,
  adminCatalog: adminCatalogTranslations,
} satisfies Record<string, Translations>

export type Namespace = keyof typeof namespaces

/** i18next resources: `{ [language]: { [namespace]: strings } }`, all bundled (no runtime loading). */
export const resources: Resource = Object.fromEntries(
  SUPPORTED_LANGUAGES.map((language) => [
    language,
    Object.fromEntries(Object.entries(namespaces).map(([namespace, translations]) => [namespace, translations[language]])),
  ]),
)
