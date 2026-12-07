import type { CartItem } from '@/features/cart'
import type { Money } from '@/shared/types/money'

/** A purchased line: product, size and color as they were when the order was placed. */
export type OrderItem = Pick<CartItem, 'variantId' | 'productId' | 'productSlug' | 'productName' | 'image' | 'size' | 'color' | 'quantity'> & {
  unitPrice: Money
  lineTotal: Money
}

export type OrderAddress = {
  city: string
  street: string
  houseNumber: string
  apartment?: string | null
  postalCode?: string | null
  notes?: string | null
}

export type OrderFulfillment = {
  method: 'DELIVERY' | 'PICKUP'
  address: OrderAddress | null
  pickupInstructions: string | null
}

export type OrderResponse = {
  orderNumber: string
  createdAt: string
  items: OrderItem[]
  subtotal: Money
  deliveryFee: Money
  total: Money
  fulfillment: OrderFulfillment
  contactName: string
  paymentStatus: 'PAID'
}
