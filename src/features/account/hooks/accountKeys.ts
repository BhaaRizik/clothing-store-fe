import { customerKeys } from '@/features/auth'
import type { Language } from '@/shared/i18n/language'
import type { AccountOrderListParams } from '../types/account'

/**
 * Under the session's customer keys: removed with the rest of the customer's data on sign-out, and never shared
 * between two sessions (another customer's token reads different keys).
 */
export const accountKeys = {
  orders: (accessToken: string | null) => [...customerKeys.session(accessToken), 'orders'] as const,
  list: (accessToken: string | null, params: AccountOrderListParams) =>
    [...accountKeys.orders(accessToken), 'list', params] as const,
  detail: (accessToken: string | null, orderNumber: string, language: Language) =>
    [...accountKeys.orders(accessToken), 'detail', orderNumber, language] as const,
}
