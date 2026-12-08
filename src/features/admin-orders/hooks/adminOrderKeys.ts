import { adminKeys } from '@/features/admin'
import type { Language } from '@/shared/i18n/language'
import type { AdminOrderListParams } from '../types/adminOrder'

/**
 * Admin order queries live under the admin keys, so signing out (or a rejected session) removes them too.
 * Details hold localized item text, so their keys end with the content language; the list has no localized text.
 */
export const adminOrderKeys = {
  all: [...adminKeys.all, 'orders'] as const,
  lists: () => [...adminOrderKeys.all, 'list'] as const,
  list: (params: AdminOrderListParams) => [...adminOrderKeys.lists(), params] as const,
  details: () => [...adminOrderKeys.all, 'detail'] as const,
  detailAnyLanguage: (orderNumber: string) => [...adminOrderKeys.details(), orderNumber] as const,
  detail: (orderNumber: string, language: Language) => [...adminOrderKeys.detailAnyLanguage(orderNumber), language] as const,
}
