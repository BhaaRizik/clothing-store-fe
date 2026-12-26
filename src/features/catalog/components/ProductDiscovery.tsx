import { useId, useState, type ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import styled from 'styled-components'
import { media } from '@/shared/theme/theme'
import { useDiscoverySearch } from '../hooks/useDiscoverySearch'
import { useProductFilterOptions } from '../hooks/useProductFilterOptions'
import { useProductListing } from '../hooks/useProductListing'
import { activeFilterCount, toFilterOptionsParams, toListingCriteria, withoutFilters, type DiscoveryScope } from '../utils/discoverySearch'
import { FilterPanel } from './FilterPanel'
import { ProductResults } from './ProductResults'
import { SortSelect } from './SortSelect'

const Layout = styled.div`
  display: grid;
  gap: ${({ theme }) => theme.space.lg};
  grid-template-columns: minmax(0, 1fr);
  align-items: start;

  ${media.lg} {
    grid-template-columns: 17rem minmax(0, 1fr);
    gap: ${({ theme }) => theme.space.xl};
  }
`

/** Below the large breakpoint the panel is behind the "Filters" button; from it on, it is a sidebar. */
const Sidebar = styled.div<{ $open: boolean }>`
  display: ${({ $open }) => ($open ? 'block' : 'none')};
  min-width: 0;

  ${media.lg} {
    display: block;
    position: sticky;
    inset-block-start: ${({ theme }) => theme.space.md};
  }
`

const FiltersToggle = styled.button`
  justify-self: start;
  min-height: 44px;
  padding: ${({ theme }) => `${theme.space.xs} ${theme.space.lg}`};
  border: 1px solid ${({ theme }) => theme.colors.text};
  border-radius: ${({ theme }) => theme.radii.pill};
  background: transparent;
  color: ${({ theme }) => theme.colors.text};
  font: inherit;
  font-weight: ${({ theme }) => theme.fontWeights.medium};
  cursor: pointer;

  &[aria-expanded='true'] {
    background: ${({ theme }) => theme.colors.surface};
  }

  ${media.lg} {
    display: none;
  }
`

const Results = styled.div`
  min-width: 0;
`

const Toolbar = styled.div`
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: ${({ theme }) => `${theme.space.sm} ${theme.space.md}`};
  margin-bottom: ${({ theme }) => theme.space.md};
`

const ResultCount = styled.p`
  font-size: ${({ theme }) => theme.fontSizes.sm};
  color: ${({ theme }) => theme.colors.textMuted};
`

type ProductDiscoveryProps = {
  scope: DiscoveryScope
  /** The category of the page (`/categories/:slug`); on `/products` the category is a filter instead. */
  fixedCategory?: string
  unknownCategoryState: ReactNode
  unfilteredEmptyState: ReactNode
}

/**
 * Product listing with filters and sort order, all kept in the URL: links are shareable, back/forward step through
 * changes, and any change starts the list again at its first page.
 */
export function ProductDiscovery({ scope, fixedCategory, unknownCategoryState, unfilteredEmptyState }: ProductDiscoveryProps) {
  const { t } = useTranslation('catalog')
  const panelId = useId()
  const [filtersOpen, setFiltersOpen] = useState(false)
  const { search, setSearch } = useDiscoverySearch(scope)
  const listing = useProductListing(toListingCriteria(search, fixedCategory))
  const options = useProductFilterOptions(toFilterOptionsParams(search, fixedCategory))
  const active = activeFilterCount(search)
  const data = listing.data

  return (
    <Layout>
      <FiltersToggle
        type="button"
        aria-expanded={filtersOpen}
        aria-controls={panelId}
        onClick={() => setFiltersOpen((open) => !open)}
      >
        {active > 0 ? t('discovery.showFiltersActive', { active }) : t('discovery.showFilters')}
      </FiltersToggle>
      <Sidebar $open={filtersOpen}>
        <FilterPanel id={panelId} search={search} onChange={setSearch} showCategory={scope === 'all'} options={options} />
      </Sidebar>
      <Results>
        <Toolbar>
          <ResultCount aria-live="polite">
            {data && data.items.length > 0 && t('products.resultCount', { count: data.totalItems, shown: data.items.length })}
          </ResultCount>
          <SortSelect value={search.sort} onChange={(sort) => setSearch({ ...search, sort })} />
        </Toolbar>
        <ProductResults
          listing={listing}
          search={search}
          onClearSearch={() => setSearch({ ...search, q: '' })}
          onClearFilters={() => setSearch(withoutFilters(search))}
          unknownCategoryState={unknownCategoryState}
          unfilteredEmptyState={unfilteredEmptyState}
        />
      </Results>
    </Layout>
  )
}
