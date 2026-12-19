import { FALLBACK_LANGUAGE, SUPPORTED_LANGUAGES, type Language } from '@/shared/i18n/language'
import type { LocalizedText } from '../types/adminCatalog'

/** The text in `language`, else English, else any language that has one (empty when none has). */
export function textIn(text: LocalizedText, language: Language): string {
  const candidates = [language, FALLBACK_LANGUAGE, ...SUPPORTED_LANGUAGES]
  for (const candidate of candidates) {
    const value = text[candidate].trim()
    if (value) return value
  }
  return ''
}

/** Only the languages that have a text, trimmed (an optional text is sent without its empty languages). */
export function nonEmptyLanguages(text: LocalizedText): Partial<LocalizedText> {
  return Object.fromEntries(
    SUPPORTED_LANGUAGES.flatMap((language) => {
      const value = text[language].trim()
      return value ? [[language, value]] : []
    }),
  )
}
