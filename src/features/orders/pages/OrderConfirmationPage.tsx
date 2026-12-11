import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useParams } from 'react-router'
import { isNotFoundError } from '@/shared/api/apiError'
import { ErrorState } from '@/shared/components/ErrorState'
import { LoadingState } from '@/shared/components/LoadingState'
import { StateMessage } from '@/shared/components/StateMessage'
import { ButtonLink } from '@/shared/components/ui/Button'
import { OrderDetailsView } from '../components/OrderDetailsView'
import { useOrder } from '../hooks/useOrder'
import { orderTokenStore } from '../utils/orderTokenStorage'

/** The order confirmation, shown only for an order this tab placed (it holds the order's access token). */
export function OrderConfirmationPage() {
  const { orderNumber = '' } = useParams()
  const { t } = useTranslation('orders')
  const { t: tCommon } = useTranslation('common')
  const [accessToken] = useState(() => orderTokenStore.read(orderNumber))
  const order = useOrder(orderNumber, accessToken)

  const notFound = (
    <StateMessage
      titleAs="h1"
      title={t('confirmation.notFoundTitle')}
      description={t('confirmation.notFoundDescription')}
      actions={<ButtonLink to="/categories">{t('confirmation.continueShopping')}</ButtonLink>}
    />
  )

  const content = (() => {
    if (!accessToken) return notFound
    if (order.isPending) return <LoadingState label={t('confirmation.loading')} />
    if (order.isError) {
      if (isNotFoundError(order.error)) return notFound
      return <ErrorState titleAs="h1" title={t('confirmation.error')} error={order.error} onRetry={() => void order.refetch()} />
    }
    return (
      <OrderDetailsView
        order={order.data}
        title={t('confirmation.title')}
        actions={<ButtonLink to="/categories">{t('confirmation.continueShopping')}</ButtonLink>}
      />
    )
  })()

  return (
    <>
      <title>{tCommon('meta.pageTitle', { page: t('confirmation.pageTitle') })}</title>
      {content}
    </>
  )
}
