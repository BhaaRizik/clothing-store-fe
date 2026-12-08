import { useTranslation } from 'react-i18next'
import { KNOWN_PAYMENT_STATUSES, type FulfillmentMethod, type FulfillmentStatus, type KnownPaymentStatus, type OrderSort } from '../types/adminOrder'

const isKnownPaymentStatus = (value: string): value is KnownPaymentStatus =>
  (KNOWN_PAYMENT_STATUSES as readonly string[]).includes(value)

/** Translated labels of the order enums. A payment status the UI does not know yet is shown as sent. */
export function useOrderLabels() {
  const { t } = useTranslation('adminOrders')
  return {
    status: (status: FulfillmentStatus) => t(`status.${status}`),
    method: (method: FulfillmentMethod) => t(`method.${method}`),
    payment: (status: string) => (isKnownPaymentStatus(status) ? t(`paymentStatus.${status}`) : status),
    sort: (sort: OrderSort) => t(`filters.sortOptions.${sort}`),
  }
}
