import type { AdminOrderDetails, AdminOrderPage, AdminOrderSummary } from '@/features/admin-orders/types/adminOrder'
import { ils } from './fixtures'

export const ADMIN_ORDER_NUMBER = 'CS-20261208-ABC234'
export const ADMIN_ORDER_PATH = `/admin/orders/${ADMIN_ORDER_NUMBER}`

export function makeAdminOrderSummary(overrides: Partial<AdminOrderSummary> = {}): AdminOrderSummary {
  return {
    orderNumber: ADMIN_ORDER_NUMBER,
    createdAt: '2026-12-08T10:15:00Z',
    contactName: 'Dana Levi',
    fulfillmentMethod: 'DELIVERY',
    itemCount: 3,
    total: ils('324.80'),
    paymentStatus: 'PAID',
    fulfillmentStatus: 'NEW',
    ...overrides,
  }
}

export function makeAdminOrderPage(items: AdminOrderSummary[], overrides: Partial<AdminOrderPage> = {}): AdminOrderPage {
  return { items, page: 0, size: 20, totalItems: items.length, totalPages: items.length > 0 ? 1 : 0, ...overrides }
}

export function makeAdminOrderDetails(overrides: Partial<AdminOrderDetails> = {}): AdminOrderDetails {
  return {
    orderNumber: ADMIN_ORDER_NUMBER,
    createdAt: '2026-12-08T10:15:00Z',
    updatedAt: '2026-12-08T11:00:00Z',
    version: 3,
    contact: { fullName: 'Dana Levi', email: 'dana@example.com', phone: '+972 50 123 4567' },
    fulfillment: {
      method: 'DELIVERY',
      address: { city: 'Haifa', street: 'Herzl', houseNumber: '12', apartment: '3', postalCode: '3303112', notes: 'Ring twice' },
      pickupInstructions: null,
    },
    items: [
      {
        variantId: 'variant-1',
        productId: 'product-1',
        productSlug: 'linen-shirt',
        productName: 'Linen Shirt',
        sku: 'LS-NAVY-M',
        image: { url: '/images/catalog/linen-shirt.svg', alt: 'Linen shirt in navy' },
        size: 'M',
        color: { code: 'navy', name: 'Navy', hexCode: '#1f2a44' },
        quantity: 2,
        unitPrice: ils('149.90'),
        lineTotal: ils('299.80'),
      },
    ],
    subtotal: ils('299.80'),
    discountTotal: ils('0.00'),
    deliveryFee: ils('25.00'),
    total: ils('324.80'),
    paymentStatus: 'PAID',
    fulfillmentStatus: 'NEW',
    payment: { provider: 'MOCK', providerPaymentId: 'mock_pay_123' },
    allowedNextStatuses: ['PROCESSING'],
    ...overrides,
  }
}
