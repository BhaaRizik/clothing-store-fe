import type { Language } from '@/shared/i18n/language'

export const ACCEPT_LANGUAGE_HEADER = 'Accept-Language'

/**
 * Request headers asking for catalog text in `language`. Services take the language explicitly, so one operation
 * (a query key, or a mutation with several requests) is fetched in one language even if the UI switches mid-flight.
 */
export const contentLanguageHeaders = (language: Language) => ({ [ACCEPT_LANGUAGE_HEADER]: language })
