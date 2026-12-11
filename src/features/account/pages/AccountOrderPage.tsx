import { useTranslation } from 'react-i18next'
import { useParams } from 'react-router'
import styled from 'styled-components'
import { OrderDetailsView } from '@/features/orders'
import { isNotFoundError } from '@/shared/api/apiError'
import { ErrorState } from '@/shared/components/ErrorState'
import { LoadingState } from '@/shared/components/LoadingState'
import { StateMessage } from '@/shared/components/StateMessage'
import { ButtonLink } from '@/shared/components/ui/Button'
import { useAccountOrder } from '../hooks/useAccountOrder'
import { ACCOUNT_ORDERS_PATH } from '../utils/accountPaths'

const Back = styled.p`
  margin-bottom: ${({ theme }) => theme.space.md};
`

/** One of the signed-in customer's orders; another customer's order reads as not found (the backend answers 404). */
export function AccountOrderPage() {
  const { orderNumber = '' } = useParams()
  const { t } = useTranslation('account')
  const { t: tCommon } = useTranslation('common')
  const order = useAccountOrder(orderNumber)
  const backLink = (
    <ButtonLink variant="secondary" to={ACCOUNT_ORDERS_PATH}>
      {t('details.backToList')}
    </ButtonLink>
  )

  const content = (() => {
    if (order.isPending) return <LoadingState label={t('details.loading')} />
    if (order.isError) {
      if (isNotFoundError(order.error)) {
        return (
          <StateMessage titleAs="h1" title={t('details.notFoundTitle')} description={t('details.notFoundDescription')} actions={backLink} />
        )
      }
      return (
        <ErrorState titleAs="h1" title={t('details.error')} error={order.error} onRetry={() => void order.refetch()} actions={backLink} />
      )
    }
    return (
      <>
        <Back>{backLink}</Back>
        <OrderDetailsView order={order.data} title={t('details.title', { orderNumber: order.data.orderNumber })} />
      </>
    )
  })()

  return (
    <>
      <title>{tCommon('meta.pageTitle', { page: t('details.pageTitle', { orderNumber }) })}</title>
      {content}
    </>
  )
}
