import { useTranslation } from 'react-i18next'
import { useLanguage } from '@/shared/i18n/useLanguage'
import type { AdminVariant } from '../types/adminCatalog'
import { textIn } from '../utils/localized'

/** A variant's label for buttons and messages: SKU, size and color in the UI language. */
export function useVariantLabel() {
  const { t } = useTranslation('adminCatalog')
  const { language } = useLanguage()
  return (variant: AdminVariant) =>
    t('variants.label', {
      sku: variant.sku,
      size: variant.size ?? t('variants.oneSize'),
      color: textIn(variant.color.name, language) || variant.color.code,
    })
}
