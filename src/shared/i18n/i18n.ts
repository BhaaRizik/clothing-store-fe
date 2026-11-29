import i18next, { type Resource } from 'i18next'
import { initReactI18next } from 'react-i18next'
import {
  applyDocumentLanguage,
  detectLanguage,
  FALLBACK_LANGUAGE,
  intlLocaleOf,
  SUPPORTED_LANGUAGES,
  toLanguage,
  type Language,
} from './language'

/** The app's i18next instance (used by `useTranslation` through `initReactI18next`). */
export const i18n = i18next.createInstance()

export const DEFAULT_NAMESPACE = 'common'

type InitI18nOptions = {
  /** Bundled translations: `{ [language]: { [namespace]: strings } }`. */
  resources: Resource
  /** Forces a language (tests); otherwise it is detected (stored choice → browser → Hebrew). */
  language?: Language
}

/** The current language as a supported code (resolved language, falling back to English). */
export const currentLanguage = (): Language => toLanguage(i18n.resolvedLanguage ?? i18n.language) ?? FALLBACK_LANGUAGE

/**
 * Initialises i18n synchronously (resources are bundled), so the first render already has the right
 * strings and `<html lang dir>`. Call once before rendering.
 */
export function initI18n({ resources, language = detectLanguage() }: InitI18nOptions): typeof i18n {
  if (!i18n.isInitialized) {
    void i18n.use(initReactI18next).init({
      resources,
      lng: language,
      fallbackLng: FALLBACK_LANGUAGE,
      supportedLngs: [...SUPPORTED_LANGUAGES],
      ns: Object.keys(resources[FALLBACK_LANGUAGE] ?? {}),
      defaultNS: DEFAULT_NAMESPACE,
      initAsync: false,
      // React escapes rendered text; i18next must not escape a second time.
      interpolation: { escapeValue: false },
      // An empty translation falls back to English instead of rendering nothing.
      returnEmptyString: false,
      // A key missing in every language never shows the raw key to customers.
      parseMissingKeyHandler: (key, defaultValue) => {
        if (import.meta.env.DEV) console.warn(`[i18n] Missing translation key: ${key}`)
        return defaultValue ?? ''
      },
      react: { useSuspense: false },
    })
    // `{{value, number}}` follows the UI language's locale (Western digits in Arabic).
    i18n.services.formatter?.add('number', (value, lng, options) =>
      new Intl.NumberFormat(intlLocaleOf(toLanguage(lng) ?? FALLBACK_LANGUAGE), options).format(Number(value)),
    )
    i18n.on('languageChanged', (lng) => applyDocumentLanguage(toLanguage(lng) ?? FALLBACK_LANGUAGE))
  } else if (i18n.language !== language) {
    void i18n.changeLanguage(language)
  }
  applyDocumentLanguage(currentLanguage())
  return i18n
}
