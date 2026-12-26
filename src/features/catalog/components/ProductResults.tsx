import { useEffect, useId, useRef, type ReactNode } from 'react'
import { Trans, useTranslation } from 'react-i18next'
import styled from 'styled-components'
import { isUnknownResourceError } from '@/shared/api/apiError'
import { describeError } from '@/shared/api/errorCopy'
import { ErrorState } from '@/shared/components/ErrorState'
import { LoadingState } from '@/shared/components/LoadingState'
import { RefreshErrorNotice } from '@/shared/components/RefreshErrorNotice'
import { StateMessage } from '@/shared/components/StateMessage'
import { Button, ButtonLink } from '@/shared/components/ui/Button'
import { ResponsiveGrid } from '@/shared/components/ui/ResponsiveGrid'
import { VisuallyHidden } from '@/shared/components/ui/VisuallyHidden'
import type { useProductListing } from '../hooks/useProductListing'
import { activeFilterCount, type DiscoverySearch } from '../utils/discoverySearch'
import { ProductCard } from './ProductCard'

const LoadMoreArea = styled.div`
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: ${({ theme }) => theme.space.md};
  margin-top: ${({ theme }) => theme.space.xl};
`

type ProductResultsProps = {
  listing: ReturnType<typeof useProductListing>
  search: DiscoverySearch
  onClearSearch: () => void
  onClearFilters: () => void
  /** Shown when the backend does not know the requested category. */
  unknownCategoryState: ReactNode
  /** Shown when nothing is listed although no search or filter narrows the list. */
  unfilteredEmptyState: ReactNode
}

/** The product grid with its loading, error and empty states, and "Load more". */
export function ProductResults({
  listing,
  search,
  onClearSearch,
  onClearFilters,
  unknownCategoryState,
  unfilteredEmptyState,
}: ProductResultsProps) {
  const { t } = useTranslation('catalog')
  const { t: tCommon } = useTranslation('common')
  const headingId = useId()
  const gridRef = useRef<HTMLUListElement>(null)
  /** Index of the first card requested by "Load more"; focused once it renders. */
  const pendingFocusIndex = useRef<number | null>(null)
  const itemCount = listing.data?.items.length ?? 0

  useEffect(() => {
    const index = pendingFocusIndex.current
    if (index === null || itemCount <= index) return
    pendingFocusIndex.current = null
    gridRef.current?.children[index]?.querySelector<HTMLAnchorElement>('a')?.focus()
  }, [itemCount])

  if (!listing.data) {
    if (isUnknownResourceError(listing.error, ['category'])) return unknownCategoryState
    if (listing.isError) {
      return <ErrorState title={t('products.error')} error={listing.error} onRetry={() => void listing.refetch()} />
    }
    return <LoadingState label={t('products.loading')} />
  }

  const { items } = listing.data
  const filtered = activeFilterCount(search) > 0
  const clearFilters = filtered && (
    <Button variant={search.q ? 'secondary' : 'primary'} onClick={onClearFilters}>
      {t('discovery.empty.clearFilters')}
    </Button>
  )

  if (items.length === 0) {
    if (search.q) {
      return (
        <StateMessage
          role="status"
          title={<Trans t={t} i18nKey="discovery.empty.searchTitle" values={{ q: search.q }} components={{ bdi: <bdi /> }} />}
          description={t('discovery.empty.searchDescription')}
          actions={
            <>
              <Button onClick={onClearSearch}>{t('discovery.empty.clearSearch')}</Button>
              {clearFilters}
              <ButtonLink variant="secondary" to="/categories">
                {t('discovery.empty.browseCategories')}
              </ButtonLink>
            </>
          }
        />
      )
    }
    if (filtered) {
      return (
        <StateMessage
          role="status"
          title={t('discovery.empty.filtersTitle')}
          description={t('discovery.empty.filtersDescription')}
          actions={clearFilters}
        />
      )
    }
    return unfilteredEmptyState
  }

  const loadMore = () => {
    // aria-disabled keeps the button focusable while loading, so guard double activation here.
    if (listing.isFetchingNextPage) return
    pendingFocusIndex.current = items.length
    void listing.fetchNextPage()
  }

  return (
    <section aria-labelledby={headingId}>
      <VisuallyHidden as="h2" id={headingId}>
        {t('products.heading')}
      </VisuallyHidden>
      {listing.isRefetchError && <RefreshErrorNotice />}
      <ResponsiveGrid ref={gridRef} $columns={{ base: 2, md: 3, lg: 3 }}>
        {items.map((product) => (
          <li key={product.id}>
            <ProductCard product={product} />
          </li>
        ))}
      </ResponsiveGrid>
      <LoadMoreArea>
        {listing.isFetchNextPageError && (
          <p role="alert">{t('products.loadMoreError', { reason: describeError(listing.error, tCommon).description })}</p>
        )}
        {listing.hasNextPage && (
          <Button variant="secondary" onClick={loadMore} aria-disabled={listing.isFetchingNextPage}>
            {listing.isFetchingNextPage ? t('products.loadingMore') : t('products.loadMore')}
          </Button>
        )}
      </LoadMoreArea>
    </section>
  )
}
