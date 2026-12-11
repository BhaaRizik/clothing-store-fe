import { useTranslation } from 'react-i18next'

const PAYMENT_STATUSES = ['PAID'] as const
const FULFILLMENT_STATUSES = ['NEW', 'PROCESSING', 'SHIPPED', 'DELIVERED', 'READY_FOR_PICKUP', 'PICKED_UP'] as const

const isOneOf = <T extends string>(values: readonly T[], value: string): value is T => (values as readonly string[]).includes(value)

/** Translated payment and fulfillment status labels; a status the UI does not know yet is shown as sent. */
export function useOrderStatusLabels() {
  const { t } = useTranslation('account')
  return {
    payment: (status: string) => (isOneOf(PAYMENT_STATUSES, status) ? t(`paymentStatus.${status}`) : status),
    fulfillment: (status: string) => (isOneOf(FULFILLMENT_STATUSES, status) ? t(`fulfillmentStatus.${status}`) : status),
  }
}
