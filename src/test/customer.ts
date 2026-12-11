import type { AccountOrderSummary } from '@/features/account/types/account'
import { customerSessionStore, type CustomerProfile } from '@/features/auth'
import { ok, type Reply } from './fakeBackend'
import { ils } from './fixtures'

export const CUSTOMER_TOKEN = 'customer-token-1'
export const CUSTOMER_EMAIL = 'dana@example.com'
export const CUSTOMER_PASSWORD = 'correct horse battery'

export const customerProfile: CustomerProfile = { fullName: 'Dana Levi', email: CUSTOMER_EMAIL, phone: '+972 50-123-4567' }

export const inOneHour = () => new Date(Date.now() + 60 * 60 * 1000).toISOString()

/** Stores a valid customer session, as after signing in. */
export const signInCustomer = (accessToken = CUSTOMER_TOKEN) => customerSessionStore.set({ accessToken, expiresAt: inOneHour() })

/** The backend's token response for register (201) and login (200). */
export const customerTokenReply = (status = 200, accessToken = 'issued-customer-token'): Reply => ({
  status,
  body: { accessToken, tokenType: 'Bearer', expiresAt: inOneHour() },
})

export function makeAccountOrder(overrides: Partial<AccountOrderSummary> = {}): AccountOrderSummary {
  return {
    orderNumber: 'CS-20261204-ABC123',
    createdAt: '2026-12-04T10:15:00Z',
    total: ils('324.80'),
    itemCount: 2,
    paymentStatus: 'PAID',
    fulfillmentStatus: 'SHIPPED',
    ...overrides,
  }
}

/** A `GET /account/orders` page; `page` is zero-based. */
export const accountOrderPage = (items: AccountOrderSummary[], { page = 0, totalItems = items.length, totalPages = 1 } = {}): Reply =>
  ok({ items, page, size: 20, totalItems, totalPages })
