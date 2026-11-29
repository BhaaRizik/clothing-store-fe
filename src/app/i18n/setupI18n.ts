import { initI18n } from '@/shared/i18n/i18n'
import type { Language } from '@/shared/i18n/language'
import { resources } from './resources'

/** Initialises i18n with every bundled namespace (detected language unless one is forced, e.g. in tests). */
export const setupI18n = (language?: Language) => initI18n({ resources, language })
