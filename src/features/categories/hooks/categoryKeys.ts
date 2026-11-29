import type { Language } from '@/shared/i18n/language'

/** Category names and descriptions are localized, so every key ends with the content language. */
export const categoryKeys = {
  all: ['categories'] as const,
  list: (language: Language) => [...categoryKeys.all, 'list', language] as const,
  detail: (slug: string, language: Language) => [...categoryKeys.all, 'detail', slug, language] as const,
}
