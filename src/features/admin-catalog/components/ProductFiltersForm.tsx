import { useId, type FormEvent } from 'react'
import { useTranslation } from 'react-i18next'
import styled from 'styled-components'
import { Button } from '@/shared/components/ui/Button'
import { FormField, Input, Select } from '@/shared/components/ui/FormField'
import { useLanguage } from '@/shared/i18n/useLanguage'
import { media } from '@/shared/theme/theme'
import type { AdminCategory } from '../types/adminCatalog'
import { textIn } from '../utils/localized'
import { EMPTY_PRODUCT_FILTERS, SEARCH_MAX_LENGTH, type ActiveFilter, type ProductFilters } from '../utils/productListSearch'
import { Actions, Panel, PanelTitle } from './styles'

const Fields = styled.div`
  display: grid;
  gap: ${({ theme }) => theme.space.md};
  grid-template-columns: minmax(0, 1fr);

  ${media.md} {
    grid-template-columns: repeat(3, minmax(0, 1fr));
  }
`

const Form = styled.form`
  display: flex;
  flex-direction: column;
  gap: ${({ theme }) => theme.space.md};
`

type ProductFiltersFormProps = {
  /** The applied filters (from the URL); the form starts from them. Remount it when they change. */
  filters: ProductFilters
  /** Categories for the category filter; without them only "All categories" is offered. */
  categories: AdminCategory[]
  onApply: (filters: ProductFilters) => void
}

const toActiveFilter = (value: FormDataEntryValue | null): ActiveFilter =>
  value === 'true' || value === 'false' ? value : ''

/** Search text, category and status of the product list; applying them updates the URL. */
export function ProductFiltersForm({ filters, categories, onApply }: ProductFiltersFormProps) {
  const { t } = useTranslation('adminCatalog')
  const { language } = useLanguage()
  const titleId = useId()
  const ids = { q: useId(), category: useId(), active: useId() }
  const known = categories.some((category) => category.id === filters.categoryId)

  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    const data = new FormData(event.currentTarget)
    onApply({
      q: String(data.get('q') ?? '').trim().slice(0, SEARCH_MAX_LENGTH),
      categoryId: String(data.get('categoryId') ?? ''),
      active: toActiveFilter(data.get('active')),
    })
  }

  return (
    <Panel aria-labelledby={titleId}>
      <PanelTitle id={titleId}>{t('products.filters.title')}</PanelTitle>
      <Form role="search" aria-labelledby={titleId} onSubmit={submit}>
        <Fields>
          <FormField id={ids.q} label={t('products.filters.q')} error={null}>
            {(control) => (
              <Input {...control} name="q" type="search" defaultValue={filters.q} maxLength={SEARCH_MAX_LENGTH} dir="auto" />
            )}
          </FormField>
          <FormField id={ids.category} label={t('products.filters.category')} error={null}>
            {(control) => (
              <Select {...control} name="categoryId" defaultValue={filters.categoryId}>
                <option value="">{t('products.filters.anyCategory')}</option>
                {!known && filters.categoryId && <option value={filters.categoryId}>{filters.categoryId}</option>}
                {categories.map((category) => (
                  <option key={category.id} value={category.id}>
                    {category.active
                      ? textIn(category.name, language)
                      : t('products.inactiveCategory', { name: textIn(category.name, language) })}
                  </option>
                ))}
              </Select>
            )}
          </FormField>
          <FormField id={ids.active} label={t('products.filters.status')} error={null}>
            {(control) => (
              <Select {...control} name="active" defaultValue={filters.active}>
                <option value="">{t('products.filters.anyStatus')}</option>
                <option value="true">{t('status.active')}</option>
                <option value="false">{t('status.inactive')}</option>
              </Select>
            )}
          </FormField>
        </Fields>
        <Actions>
          <Button type="submit">{t('products.filters.apply')}</Button>
          <Button variant="secondary" onClick={() => onApply(EMPTY_PRODUCT_FILTERS)}>
            {t('products.filters.clear')}
          </Button>
        </Actions>
      </Form>
    </Panel>
  )
}
