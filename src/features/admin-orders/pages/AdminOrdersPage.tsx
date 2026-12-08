import { useEffect, useId, useRef } from 'react'
import { useTranslation } from 'react-i18next'
import { useSearchParams } from 'react-router'
import styled from 'styled-components'
import { ErrorState } from '@/shared/components/ErrorState'
import { LoadingState } from '@/shared/components/LoadingState'
import { RefreshErrorNotice } from '@/shared/components/RefreshErrorNotice'
import { StateMessage } from '@/shared/components/StateMessage'
import { ButtonLink } from '@/shared/components/ui/Button'
import { PageTitle } from '@/shared/components/ui/PageTitle'
import { OrderFiltersForm } from '../components/OrderFiltersForm'
import { OrderList } from '../components/OrderList'
import { Pagination } from '../components/Pagination'
import { PanelTitle } from '../components/styles'
import { useAdminOrders } from '../hooks/useAdminOrders'
import { useOrderLabels } from '../hooks/useOrderLabels'
import type { OrderFilters } from '../schemas/orderFiltersSchema'
import {
  ADMIN_ORDERS_PATH,
  clearedFilters,
  hasActiveFilters,
  orderListQueryString,
  parseOrderListSearch,
  toListParams,
  toOrderListSearchParams,
} from '../utils/orderListSearch'

const Page = styled.div`
  display: flex;
  flex-direction: column;
  gap: ${({ theme }) => theme.space.lg};
`

const Results = styled.section`
  display: flex;
  flex-direction: column;
  gap: ${({ theme }) => theme.space.md};

  &[aria-busy='true'] {
    opacity: 0.7;
  }
`

const Summary = styled.p`
  color: ${({ theme }) => theme.colors.textMuted};
`

/** Moves focus to `ref` when `value` changes after the first render (e.g. the results heading after paging). */
function useFocusOnChange<T>(value: T) {
  const ref = useRef<HTMLHeadingElement>(null)
  const previous = useRef(value)
  useEffect(() => {
    if (Object.is(previous.current, value)) return
    previous.current = value
    ref.current?.focus({ preventScroll: false })
  }, [value])
  return ref
}

/** Admin order list: filters, sort and page live in the URL, so links, reload and "back" keep the view. */
export function AdminOrdersPage() {
  const { t } = useTranslation('adminOrders')
  const { t: tCommon } = useTranslation('common')
  const labels = useOrderLabels()
  const [searchParams, setSearchParams] = useSearchParams()
  const search = parseOrderListSearch(searchParams)
  const { filters, page } = search
  const orders = useAdminOrders(toListParams(search))
  const resultsTitleId = useId()
  const resultsTitleRef = useFocusOnChange(page)

  const listSearch = orderListQueryString(search)
  const filtersActive = hasActiveFilters(filters)
  const clearedHref = `${ADMIN_ORDERS_PATH}${orderListQueryString({ filters: clearedFilters(filters), page: 1 })}`
  const pageHref = (target: number) => `${ADMIN_ORDERS_PATH}${orderListQueryString({ filters, page: target })}`

  const applyFilters = (next: OrderFilters) => setSearchParams(toOrderListSearchParams({ filters: next, page: 1 }))
  const clearFilters = () => setSearchParams(toOrderListSearchParams({ filters: clearedFilters(filters), page: 1 }))
  const clearAction = filtersActive ? (
    <ButtonLink variant="secondary" to={clearedHref}>
      {t('filters.clear')}
    </ButtonLink>
  ) : undefined

  const results = (() => {
    if (orders.isPending) return <LoadingState label={t('list.loading')} />
    if (orders.isError && !orders.data) {
      return (
        <ErrorState titleAs="h3" title={t('list.error')} error={orders.error} onRetry={() => void orders.refetch()} actions={clearAction} />
      )
    }
    const data = orders.data
    if (data.totalItems === 0) {
      return filtersActive ? (
        <StateMessage
          titleAs="h3"
          title={t('list.noMatchesTitle')}
          description={t('list.noMatchesDescription')}
          actions={clearAction}
        />
      ) : (
        <StateMessage titleAs="h3" title={t('list.emptyTitle')} description={t('list.emptyDescription')} />
      )
    }
    if (data.items.length === 0) {
      return (
        <StateMessage
          titleAs="h3"
          title={t('list.pageEmptyTitle')}
          description={t('list.pageEmptyDescription')}
          actions={<ButtonLink to={pageHref(1)}>{t('list.firstPage')}</ButtonLink>}
        />
      )
    }
    return (
      <>
        {orders.isError && <RefreshErrorNotice />}
        <Summary>{t('list.totalOrders', { total: data.totalItems })}</Summary>
        <OrderList orders={data.items} caption={t('list.caption', { sort: labels.sort(filters.sort) })} listSearch={listSearch} />
        <Pagination page={data.page + 1} pages={data.totalPages} hrefOf={pageHref} />
      </>
    )
  })()

  return (
    <>
      <title>{tCommon('meta.pageTitle', { page: t('list.pageTitle') })}</title>
      <Page>
        <PageTitle>{t('list.title')}</PageTitle>
        {/* Remounted when the applied filters change (e.g. "back"), so the form always shows what is applied. */}
        <OrderFiltersForm
          key={toOrderListSearchParams({ filters, page: 1 }).toString()}
          filters={filters}
          onApply={applyFilters}
          onClear={clearFilters}
        />
        <Results aria-labelledby={resultsTitleId} aria-busy={orders.isPlaceholderData || undefined}>
          <PanelTitle id={resultsTitleId} ref={resultsTitleRef} tabIndex={-1}>
            {t('list.resultsTitle')}
          </PanelTitle>
          {results}
        </Results>
      </Page>
    </>
  )
}
