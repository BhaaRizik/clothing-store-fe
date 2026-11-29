import { intlLocaleOf, isLanguage, type Language } from '@/shared/i18n/language'
import type { Money } from '@/shared/types/money'

/** Locale used only when no UI language/locale is passed (UI callers always pass the current language). */
export const DEFAULT_LOCALE = 'en-US'

/** English fallback text; UI callers pass the translated text (see `useLocaleFormat`). */
export const PRICE_UNAVAILABLE = 'Price unavailable'

const DECIMAL_AMOUNT = /^-?\d+(\.\d+)?$/

/** Raw "amount currency" text for values Intl cannot format; never prints "null"/"undefined". */
function rawMoney(amount: string, currency: unknown): string {
  return typeof currency === 'string' && currency.trim() !== '' ? `${amount} ${currency.trim()}` : amount
}

/** A UI language (`he`, `en`, `ar`) maps to its Intl locale; anything else is used as a BCP 47 locale. */
const toIntlLocale = (localeOrLanguage: Language | string): string =>
  isLanguage(localeOrLanguage) ? intlLocaleOf(localeOrLanguage) : localeOrLanguage

/**
 * Formats an API Money value using its own currency (never converted). Never throws and never performs price calculations.
 * `localeOrLanguage`: a UI language (`he` → he-IL, `en` → en-IL, `ar` → ar-IL with Western digits) or a BCP 47 locale.
 * - missing money/amount → `unavailableText` ("Price unavailable")
 * - non-decimal amount or unknown currency → raw amount (+ currency)
 */
export function formatMoney(
  money: Money | null | undefined,
  localeOrLanguage: Language | string = DEFAULT_LOCALE,
  unavailableText: string = PRICE_UNAVAILABLE,
): string {
  // Runtime values come from the network, so guard beyond what the static type promises.
  const amount: unknown = money?.amount
  const currency: unknown = money?.currency
  if (typeof amount !== 'string' || amount.trim() === '') return unavailableText

  const trimmed = amount.trim()
  if (!DECIMAL_AMOUNT.test(trimmed) || typeof currency !== 'string') return rawMoney(trimmed, currency)

  try {
    return new Intl.NumberFormat(toIntlLocale(localeOrLanguage), { style: 'currency', currency }).format(Number(trimmed))
  } catch {
    // Unknown/invalid ISO currency code.
    return rawMoney(trimmed, currency)
  }
}

/** Formats a count or quantity with the UI language's locale (Western digits in Arabic). */
export function formatNumber(value: number, language: Language): string {
  return new Intl.NumberFormat(intlLocaleOf(language)).format(value)
}
