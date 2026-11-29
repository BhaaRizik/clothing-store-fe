import { useTranslation } from 'react-i18next'
import { directionOf, FALLBACK_LANGUAGE, storeLanguage, toLanguage, type Direction, type Language } from './language'

type LanguageState = {
  language: Language
  dir: Direction
  /** Switches the UI language immediately (no reload) and remembers it as the user's explicit choice. */
  setLanguage: (language: Language) => void
}

export function useLanguage(): LanguageState {
  // Subscribes to language changes, so callers re-render with the new language.
  const { i18n } = useTranslation()
  const language = toLanguage(i18n.resolvedLanguage ?? i18n.language) ?? FALLBACK_LANGUAGE

  const setLanguage = (next: Language) => {
    storeLanguage(next)
    void i18n.changeLanguage(next)
  }

  return { language, dir: directionOf(language), setLanguage }
}
