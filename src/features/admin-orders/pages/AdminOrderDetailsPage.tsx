import { useTranslation } from 'react-i18next'
import { useLocation, useParams } from 'react-router'
import styled from 'styled-components'
import { isApiError, isNotFoundError } from '@/shared/api/apiError'
import { ErrorState } from '@/shared/components/ErrorState'
import { LoadingState } from '@/shared/components/LoadingState'
import { RefreshErrorNotice } from '@/shared/components/RefreshErrorNotice'
import { StateMessage } from '@/shared/components/StateMessage'
import { ButtonLink } from '@/shared/components/ui/Button'
import { AdminOrderDetailsView } from '../components/AdminOrderDetailsView'
import { TextLink } from '../components/styles'
import { useAdminOrder } from '../hooks/useAdminOrder'
import { ADMIN_ORDERS_PATH, listSearchFromState } from '../utils/orderListSearch'

const Back = styled.p`
  margin-bottom: ${({ theme }) => theme.space.md};
`

/** No such order: 404, or the backend rejecting a malformed order number (400 VALIDATION_ERROR). */
const isUnknownOrder = (error: unknown): boolean =>
  isNotFoundError(error) || (isApiError(error) && error.status === 400 && error.code === 'VALIDATION_ERROR')

/** One order for store staff. "Back to orders" returns to the list view (filters, page) the admin came from. */
export function AdminOrderDetailsPage() {
  const { orderNumber = '' } = useParams()
  const { state } = useLocation()
  const { t } = useTranslation('adminOrders')
  const { t: tCommon } = useTranslation('common')
  const order = useAdminOrder(orderNumber)
  const listHref = `${ADMIN_ORDERS_PATH}${listSearchFromState(state)}`

  const content = (() => {
    if (order.isPending) return <LoadingState label={t('details.loading')} />
    if (order.isError && !order.data) {
      if (isUnknownOrder(order.error)) {
        return (
          <StateMessage
            titleAs="h1"
            title={t('details.notFoundTitle')}
            description={t('details.notFoundDescription')}
            actions={<ButtonLink to={listHref}>{t('details.backToList')}</ButtonLink>}
          />
        )
      }
      return <ErrorState titleAs="h1" title={t('details.error')} error={order.error} onRetry={() => void order.refetch()} />
    }
    return (
      <>
        {order.isError && <RefreshErrorNotice />}
        <AdminOrderDetailsView order={order.data} />
      </>
    )
  })()

  return (
    <>
      <title>{tCommon('meta.pageTitle', { page: t('details.pageTitle', { orderNumber }) })}</title>
      <Back>
        <TextLink to={listHref}>{t('details.backToList')}</TextLink>
      </Back>
      {content}
    </>
  )
}
