import { useTranslation } from 'react-i18next'
import type { Money } from '@/shared/types/money'
import { formatMoney, formatNumber } from '@/shared/utils/formatMoney'
import { useLanguage } from './useLanguage'

/** Money and number formatters bound to the current UI language. */
export function useLocaleFormat() {
  const { language } = useLanguage()
  const { t } = useTranslation('common')
  return {
    formatMoney: (money: Money | null | undefined) => formatMoney(money, language, t('price.unavailable')),
    formatNumber: (value: number) => formatNumber(value, language),
  }
}
