import { describe, expect, it } from 'vitest'
import { makeAdminOrderDetails, makeAdminOrderPage, makeAdminOrderSummary } from '@/test/adminOrders'
import { adminOrderDetailsSchema, adminOrderPageSchema } from './adminOrderSchemas'

describe('admin order response schemas', () => {
  it('parse the list and the details as the backend sends them', () => {
    const page = makeAdminOrderPage([makeAdminOrderSummary()])
    expect(adminOrderPageSchema.parse(page)).toEqual(page)
    const details = makeAdminOrderDetails()
    expect(adminOrderDetailsSchema.parse(details)).toEqual(details)
  })

  it('accept a payment status the UI does not know yet', () => {
    expect(adminOrderPageSchema.parse(makeAdminOrderPage([makeAdminOrderSummary({ paymentStatus: 'REFUNDED' })])).items[0]?.paymentStatus).toBe(
      'REFUNDED',
    )
  })

  it('accept a pickup order without address and an item whose product details are gone', () => {
    const details = makeAdminOrderDetails({
      fulfillment: { method: 'PICKUP', address: null, pickupInstructions: 'Herzl 1, Haifa' },
      items: [{ ...makeAdminOrderDetails().items[0]!, productName: null, productSlug: null, image: null, color: null, size: null }],
    })
    expect(adminOrderDetailsSchema.safeParse(details).success).toBe(true)
  })

  it('reject an unknown fulfillment status, also among the allowed next statuses', () => {
    expect(adminOrderDetailsSchema.safeParse({ ...makeAdminOrderDetails(), fulfillmentStatus: 'CANCELLED' }).success).toBe(false)
    expect(adminOrderDetailsSchema.safeParse({ ...makeAdminOrderDetails(), allowedNextStatuses: ['CANCELLED'] }).success).toBe(false)
  })

  it('reject details without a version (needed to update the status safely)', () => {
    const { version: _version, ...withoutVersion } = makeAdminOrderDetails()
    expect(adminOrderDetailsSchema.safeParse(withoutVersion).success).toBe(false)
  })
})
