import { useTranslation } from 'react-i18next'
import { cartErrorMessage } from '../utils/cartErrorMessage'

/** `cartErrorMessage` in the current UI language. */
export function useCartErrorMessage() {
  const { t: cart } = useTranslation('cart')
  const { t: common } = useTranslation('common')
  return (error: unknown, fallbackMaxQuantity?: number | null) => cartErrorMessage(error, { cart, common }, fallbackMaxQuantity)
}
