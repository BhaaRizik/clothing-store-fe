import type { Language } from '@/shared/i18n/language'

export const orderKeys = {
  all: ['orders'] as const,
  detail: (orderNumber: string, language: Language) => [...orderKeys.all, orderNumber, language] as const,
}
