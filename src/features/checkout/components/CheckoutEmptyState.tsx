import { useTranslation } from 'react-i18next'
import { StateMessage } from '@/shared/components/StateMessage'
import { ButtonLink } from '@/shared/components/ui/Button'

export function CheckoutEmptyState() {
  const { t } = useTranslation('checkout')
  return (
    <StateMessage
      title={t('page.emptyTitle')}
      description={t('page.emptyDescription')}
      actions={<ButtonLink to="/categories">{t('page.continueShopping')}</ButtonLink>}
    />
  )
}
