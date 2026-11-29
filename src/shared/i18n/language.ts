export const SUPPORTED_LANGUAGES = ['he', 'en', 'ar'] as const

export type Language = (typeof SUPPORTED_LANGUAGES)[number]

export type Direction = 'rtl' | 'ltr'

/** Language of a first visit when neither a stored choice nor a supported browser language exists. */
export const DEFAULT_LANGUAGE: Language = 'he'

/** Language of the source strings; used for any string missing in the current language. */
export const FALLBACK_LANGUAGE: Language = 'en'

export const LANGUAGE_STORAGE_KEY = 'clothing-store.language'

/** Each language's name in that language, as shown in the language switcher. */
export const LANGUAGE_NAMES: Record<Language, string> = {
  he: 'עברית',
  en: 'English',
  ar: 'العربية',
}

const RTL_LANGUAGES: ReadonlySet<Language> = new Set(['he', 'ar'])

/**
 * Intl locale per UI language. Israel region for all three (the store sells in ILS);
 * Arabic is forced to Western (Latin) digits.
 */
const INTL_LOCALES: Record<Language, string> = {
  he: 'he-IL',
  en: 'en-IL',
  ar: 'ar-IL-u-nu-latn',
}

/** Legacy or alternative primary subtags browsers may still report. */
const ALIASES: Record<string, Language> = { iw: 'he' }

export const isLanguage = (value: unknown): value is Language =>
  typeof value === 'string' && (SUPPORTED_LANGUAGES as readonly string[]).includes(value)

export const directionOf = (language: Language): Direction => (RTL_LANGUAGES.has(language) ? 'rtl' : 'ltr')

export const intlLocaleOf = (language: Language): string => INTL_LOCALES[language]

/** Maps a BCP 47 tag (`he-IL`, `ar`, `en-US`, `iw`) to a supported language by its primary subtag. */
export function toLanguage(tag: string | null | undefined): Language | null {
  if (typeof tag !== 'string') return null
  const primary = tag.trim().toLowerCase().split(/[-_]/)[0] ?? ''
  if (isLanguage(primary)) return primary
  return ALIASES[primary] ?? null
}

/** The first browser language (in preference order) that the store supports. */
export function matchBrowserLanguage(browserLanguages: readonly string[] | null | undefined): Language | null {
  for (const tag of browserLanguages ?? []) {
    const language = toLanguage(tag)
    if (language) return language
  }
  return null
}

function storage(): Storage | null {
  try {
    return window.localStorage
  } catch {
    return null
  }
}

/** The language the user chose explicitly, or null (nothing stored, invalid value, or storage blocked). */
export function readStoredLanguage(): Language | null {
  try {
    const value = storage()?.getItem(LANGUAGE_STORAGE_KEY)
    return isLanguage(value) ? value : null
  } catch {
    return null
  }
}

/** Persists an explicit choice. A blocked storage only means the choice lasts for this page session. */
export function storeLanguage(language: Language): void {
  try {
    storage()?.setItem(LANGUAGE_STORAGE_KEY, language)
  } catch {
    // Storage blocked or full: the language still changes for this session.
  }
}

function browserLanguages(): readonly string[] {
  if (typeof navigator === 'undefined') return []
  if (navigator.languages?.length) return navigator.languages
  return navigator.language ? [navigator.language] : []
}

type DetectionSources = {
  stored: Language | null
  browser: readonly string[]
}

/** Stored explicit choice → first supported browser language → Hebrew. */
export function detectLanguage(
  { stored, browser }: DetectionSources = { stored: readStoredLanguage(), browser: browserLanguages() },
): Language {
  return stored ?? matchBrowserLanguage(browser) ?? DEFAULT_LANGUAGE
}

/** Sets `<html lang dir>` so the browser, assistive technology and CSS logical properties follow the language. */
export function applyDocumentLanguage(language: Language, root: HTMLElement = document.documentElement): void {
  root.lang = language
  root.dir = directionOf(language)
}
