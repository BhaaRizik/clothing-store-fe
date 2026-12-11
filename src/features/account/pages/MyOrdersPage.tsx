import { useTranslation } from 'react-i18next'
import { useSearchParams } from 'react-router'
import styled from 'styled-components'
import { ErrorState } from '@/shared/components/ErrorState'
import { LoadingState } from '@/shared/components/LoadingState'
import { RefreshErrorNotice } from '@/shared/components/RefreshErrorNotice'
import { StateMessage } from '@/shared/components/StateMessage'
import { ButtonLink } from '@/shared/components/ui/Button'
import { PageTitle } from '@/shared/components/ui/PageTitle'
import { AccountOrderList } from '../components/AccountOrderList'
import { AccountPagination } from '../components/AccountPagination'
import { useAccountOrders } from '../hooks/useAccountOrders'
import { ACCOUNT_ORDERS_PAGE_SIZE, accountOrdersPagePath, parsePage } from '../utils/accountPaths'

const Page = styled.div`
  display: flex;
  flex-direction: column;
  gap: ${({ theme }) => theme.space.lg};
`

const Results = styled.div`
  display: flex;
  flex-direction: column;
  gap: ${({ theme }) => theme.space.md};

  &[aria-busy='true'] {
    opacity: 0.7;
  }
`

/** Orders the customer placed while signed in, newest first; the page number lives in the URL (`?page=`). */
export function MyOrdersPage() {
  const { t } = useTranslation('account')
  const { t: tCommon } = useTranslation('common')
  const [searchParams] = useSearchParams()
  const page = parsePage(searchParams.get('page'))
  const orders = useAccountOrders({ page: page - 1, size: ACCOUNT_ORDERS_PAGE_SIZE })

  const content = (() => {
    if (orders.isPending) return <LoadingState label={t('list.loading')} />
    if (orders.isError && !orders.data) {
      return <ErrorState title={t('list.error')} error={orders.error} onRetry={() => void orders.refetch()} />
    }
    const data = orders.data
    if (data.totalItems === 0) {
      return (
        <StateMessage
          title={t('list.emptyTitle')}
          description={t('list.emptyDescription')}
          actions={
            <>
              <ButtonLink to="/categories">{tCommon('actions.browseCategories')}</ButtonLink>
              <ButtonLink variant="secondary" to="/">
                {tCommon('actions.goHome')}
              </ButtonLink>
            </>
          }
        />
      )
    }
    if (data.items.length === 0) {
      return (
        <StateMessage
          title={t('list.pageEmptyTitle')}
          description={t('list.pageEmptyDescription')}
          actions={<ButtonLink to={accountOrdersPagePath(1)}>{t('list.firstPage')}</ButtonLink>}
        />
      )
    }
    return (
      <Results aria-busy={orders.isPlaceholderData || undefined}>
        {orders.isError && <RefreshErrorNotice />}
        <AccountOrderList orders={data.items} label={t('list.label')} />
        <AccountPagination page={data.page + 1} pages={data.totalPages} hrefOf={accountOrdersPagePath} />
      </Results>
    )
  })()

  return (
    <>
      <title>{tCommon('meta.pageTitle', { page: t('list.pageTitle') })}</title>
      <Page>
        <PageTitle>{t('list.title')}</PageTitle>
        {content}
      </Page>
    </>
  )
}
