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
import { useLocaleFormat } from '@/shared/i18n/useLocaleFormat'
import { Pagination } from '../components/Pagination'
import { ProductFiltersForm } from '../components/ProductFiltersForm'
import { ProductTable } from '../components/ProductTable'
import { Muted, Page, PageHeader, PanelTitle } from '../components/styles'
import { useAdminCategories } from '../hooks/useAdminCategories'
import { useAdminProducts } from '../hooks/useAdminProducts'
import {
  ADMIN_PRODUCTS_PATH,
  hasActiveFilters,
  NEW_PRODUCT_PATH,
  parseProductListSearch,
  productListQueryString,
  toProductListParams,
  toProductListSearchParams,
  type ProductFilters,
} from '../utils/productListSearch'

const Results = styled.section`
  display: flex;
  flex-direction: column;
  gap: ${({ theme }) => theme.space.md};

  &[aria-busy='true'] {
    opacity: 0.7;
  }
`

/** Moves focus to the results heading when `value` changes after the first render (e.g. after paging). */
function useFocusOnChange<T>(value: T) {
  const ref = useRef<HTMLHeadingElement>(null)
  const previous = useRef(value)
  useEffect(() => {
    if (Object.is(previous.current, value)) return
    previous.current = value
    ref.current?.focus()
  }, [value])
  return ref
}

/** Admin product list: search, category and status filters and the page live in the URL. */
export function AdminProductsPage() {
  const { t } = useTranslation('adminCatalog')
  const { t: tCommon } = useTranslation('common')
  const { formatNumber } = useLocaleFormat()
  const [searchParams, setSearchParams] = useSearchParams()
  const search = parseProductListSearch(searchParams)
  const { filters, page } = search
  const products = useAdminProducts(toProductListParams(search))
  const categories = useAdminCategories()
  const resultsTitleId = useId()
  const resultsTitleRef = useFocusOnChange(page)

  const listSearch = productListQueryString(search)
  const filtersActive = hasActiveFilters(filters)
  const pageHref = (target: number) => `${ADMIN_PRODUCTS_PATH}${productListQueryString({ filters, page: target })}`
  const applyFilters = (next: ProductFilters) => setSearchParams(toProductListSearchParams({ filters: next, page: 1 }))
  const clearAction = filtersActive ? (
    <ButtonLink variant="secondary" to={ADMIN_PRODUCTS_PATH}>
      {t('products.filters.clear')}
    </ButtonLink>
  ) : undefined

  const results = (() => {
    if (products.isPending) return <LoadingState label={t('products.loading')} />
    if (products.isError && !products.data) {
      return (
        <ErrorState titleAs="h3" title={t('products.error')} error={products.error} onRetry={() => void products.refetch()} actions={clearAction} />
      )
    }
    const data = products.data
    if (data.totalItems === 0) {
      return filtersActive ? (
        <StateMessage titleAs="h3" title={t('products.noMatchesTitle')} description={t('products.noMatchesDescription')} actions={clearAction} />
      ) : (
        <StateMessage
          titleAs="h3"
          title={t('products.emptyTitle')}
          description={t('products.emptyDescription')}
          actions={<ButtonLink to={NEW_PRODUCT_PATH}>{t('products.new')}</ButtonLink>}
        />
      )
    }
    if (data.items.length === 0) {
      return (
        <StateMessage
          titleAs="h3"
          title={t('products.pageEmptyTitle')}
          actions={<ButtonLink to={pageHref(1)}>{t('pagination.firstPage')}</ButtonLink>}
        />
      )
    }
    return (
      <>
        {products.isError && <RefreshErrorNotice />}
        <Muted>{t('products.total', { total: formatNumber(data.totalItems) })}</Muted>
        <ProductTable products={data.items} listSearch={listSearch} />
        <Pagination page={data.page + 1} pages={data.totalPages} hrefOf={pageHref} />
      </>
    )
  })()

  return (
    <>
      <title>{tCommon('meta.pageTitle', { page: t('products.pageTitle') })}</title>
      <Page>
        <PageHeader>
          <PageTitle>{t('products.title')}</PageTitle>
          <ButtonLink to={NEW_PRODUCT_PATH}>{t('products.new')}</ButtonLink>
        </PageHeader>
        <Muted>{t('products.intro')}</Muted>
        {/* Remounted when the applied filters change (e.g. "back"), so the form always shows what is applied. */}
        <ProductFiltersForm
          key={`${toProductListSearchParams({ filters, page: 1 }).toString()}|${categories.data?.length ?? 0}`}
          filters={filters}
          categories={categories.data ?? []}
          onApply={applyFilters}
        />
        <Results aria-labelledby={resultsTitleId} aria-busy={products.isPlaceholderData || undefined}>
          <PanelTitle id={resultsTitleId} ref={resultsTitleRef} tabIndex={-1}>
            {t('products.resultsTitle')}
          </PanelTitle>
          {results}
        </Results>
      </Page>
    </>
  )
}

