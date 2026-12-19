import { useId, type ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import styled from 'styled-components'
import { useCategories } from '@/features/categories'
import { Button } from '@/shared/components/ui/Button'
import { Select } from '@/shared/components/ui/FormField'
import { safeHex } from '@/shared/utils/safeHex'
import type { ProductFilterOptions } from '../types/product'
import { activeFilterCount, toggleValue, withoutFilters, type DiscoverySearch } from '../utils/discoverySearch'
import { FilterFieldset, FilterLegend } from './filterStyles'
import { PriceRangeFilter } from './PriceRangeFilter'

const Panel = styled.section`
  display: flex;
  flex-direction: column;
  gap: ${({ theme }) => theme.space.lg};
  min-width: 0;
  padding: ${({ theme }) => theme.space.md};
  border-radius: ${({ theme }) => theme.radii.lg};
  background: ${({ theme }) => theme.colors.surface};
`

const Title = styled.h2`
  font-size: ${({ theme }) => theme.fontSizes.lg};
`

const Label = styled.label`
  display: block;
  margin-bottom: ${({ theme }) => theme.space.xs};
  font-weight: ${({ theme }) => theme.fontWeights.bold};
`

const Options = styled.ul`
  display: flex;
  flex-wrap: wrap;
  gap: ${({ theme }) => theme.space.xs};
  margin: 0;
  padding: 0;
  list-style: none;
`

const OptionLabel = styled.label`
  display: inline-flex;
  align-items: center;
  gap: ${({ theme }) => theme.space.xs};
  min-height: 44px;
  padding-inline: ${({ theme }) => theme.space.sm};
  border: 1px solid ${({ theme }) => theme.colors.border};
  border-radius: ${({ theme }) => theme.radii.pill};
  background: ${({ theme }) => theme.colors.background};
  cursor: pointer;

  &:has(input:checked) {
    border-color: ${({ theme }) => theme.colors.text};
    font-weight: ${({ theme }) => theme.fontWeights.medium};
  }

  &:has(input:focus-visible) {
    outline: 3px solid ${({ theme }) => theme.colors.focus};
    outline-offset: 2px;
  }

  input {
    width: 1rem;
    height: 1rem;
    margin: 0;
    accent-color: ${({ theme }) => theme.colors.primary};
  }
`

const Swatch = styled.span<{ $hex: string | null }>`
  flex-shrink: 0;
  width: 1.25rem;
  height: 1.25rem;
  border-radius: ${({ theme }) => theme.radii.pill};
  border: 1px solid ${({ theme }) => theme.colors.border};
  background: ${({ $hex, theme }) =>
    $hex ?? `repeating-linear-gradient(45deg, ${theme.colors.surfaceMuted} 0 3px, ${theme.colors.background} 3px 6px)`};
`

const Notice = styled.div`
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: ${({ theme }) => theme.space.xs};
  font-size: ${({ theme }) => theme.fontSizes.sm};
  color: ${({ theme }) => theme.colors.textMuted};
`

type CheckOption = { value: string; label: ReactNode }

type CheckboxGroupProps = {
  legend: string
  options: CheckOption[]
  selected: string[]
  onToggle: (value: string) => void
}

/** A multi-select filter (any of the checked values matches). */
function CheckboxGroup({ legend, options, selected, onToggle }: CheckboxGroupProps) {
  return (
    <FilterFieldset>
      <FilterLegend>{legend}</FilterLegend>
      <Options>
        {options.map((option) => (
          <li key={option.value}>
            <OptionLabel>
              <input type="checkbox" checked={selected.includes(option.value)} onChange={() => onToggle(option.value)} />
              {option.label}
            </OptionLabel>
          </li>
        ))}
      </Options>
    </FilterFieldset>
  )
}

/** The options to offer, plus any selected value they lack (an old link), so it can still be unchecked. */
function withSelected<T>(options: T[], selected: string[], valueOf: (option: T) => string, missing: (value: string) => T): T[] {
  const known = new Set(options.map(valueOf))
  return [...options, ...selected.filter((value) => !known.has(value)).map(missing)]
}

function CategoryFilter({ value, onChange }: { value: string; onChange: (category: string) => void }) {
  const { t } = useTranslation('catalog')
  const id = useId()
  const categories = useCategories()
  const list = categories.data ?? []
  const unknown = value !== '' && !list.some((category) => category.slug === value)
  return (
    <div>
      <Label htmlFor={id}>{t('discovery.category')}</Label>
      <Select id={id} value={value} onChange={(event) => onChange(event.target.value)}>
        <option value="">{t('discovery.allCategories')}</option>
        {list.map((category) => (
          <option key={category.id} value={category.slug}>
            {category.name}
          </option>
        ))}
        {unknown && <option value={value}>{value}</option>}
      </Select>
    </div>
  )
}

type FilterOptionsQuery = {
  data: ProductFilterOptions | undefined
  isError: boolean
  isFetching: boolean
  refetch: () => unknown
}

type FilterPanelProps = {
  id: string
  search: DiscoverySearch
  onChange: (search: DiscoverySearch) => void
  /** Whether the category is a filter here (`/products`) rather than fixed by the page. */
  showCategory: boolean
  options: FilterOptionsQuery
}

/**
 * Category (on `/products`), price, size and color filters. Size and color are offered only when the products in
 * scope have them. Every change updates the URL, which drives the product list.
 */
export function FilterPanel({ id, search, onChange, showCategory, options }: FilterPanelProps) {
  const { t } = useTranslation('catalog')
  const { t: tCommon } = useTranslation('common')
  const titleId = useId()
  const sizes = withSelected(options.data?.sizes ?? [], search.sizes, (size) => size, (size) => size)
  const colors = withSelected(
    options.data?.colors ?? [],
    search.colors,
    (color) => color.code,
    (code) => ({ code, name: code, hexCode: null }),
  )

  return (
    <Panel id={id} aria-labelledby={titleId}>
      <Title id={titleId}>{t('discovery.filtersTitle')}</Title>
      {showCategory && <CategoryFilter value={search.category} onChange={(category) => onChange({ ...search, category })} />}
      <PriceRangeFilter
        // A new applied range (e.g. "Clear all filters", back/forward) resets what was typed.
        key={`${search.minPrice}|${search.maxPrice}`}
        minPrice={search.minPrice}
        maxPrice={search.maxPrice}
        range={options.data?.priceRange}
        onApply={(range) => onChange({ ...search, ...range })}
      />
      {sizes.length > 0 && (
        <CheckboxGroup
          legend={t('discovery.sizes')}
          options={sizes.map((size) => ({ value: size, label: <bdi>{size}</bdi> }))}
          selected={search.sizes}
          onToggle={(size) => onChange({ ...search, sizes: toggleValue(search.sizes, size) })}
        />
      )}
      {colors.length > 0 && (
        <CheckboxGroup
          legend={t('discovery.colors')}
          options={colors.map((color) => ({
            value: color.code,
            label: (
              <>
                <Swatch $hex={safeHex(color.hexCode)} aria-hidden="true" />
                <bdi>{color.name}</bdi>
              </>
            ),
          }))}
          selected={search.colors}
          onToggle={(code) => onChange({ ...search, colors: toggleValue(search.colors, code) })}
        />
      )}
      {!options.data && options.isError && (
        <Notice>
          <span>{t('discovery.optionsError')}</span>
          <Button variant="secondary" onClick={() => void options.refetch()} aria-disabled={options.isFetching}>
            {tCommon('actions.tryAgain')}
          </Button>
        </Notice>
      )}
      {activeFilterCount(search) > 0 && (
        <Button variant="secondary" onClick={() => onChange(withoutFilters(search))}>
          {t('discovery.clearAll')}
        </Button>
      )}
    </Panel>
  )
}
