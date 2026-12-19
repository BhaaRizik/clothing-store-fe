import { useId } from 'react'
import { useTranslation } from 'react-i18next'
import styled from 'styled-components'
import { Select } from '@/shared/components/ui/FormField'
import { DISCOVERY_SORTS, sortSchema, type DiscoverySort } from '../schemas/discoverySearchSchema'

const Field = styled.div`
  display: flex;
  align-items: center;
  gap: ${({ theme }) => theme.space.xs};
  min-width: 0;
`

const Label = styled.label`
  flex-shrink: 0;
  font-size: ${({ theme }) => theme.fontSizes.sm};
  font-weight: ${({ theme }) => theme.fontWeights.medium};
`

type SortSelectProps = {
  value: DiscoverySort
  onChange: (sort: DiscoverySort) => void
}

/** Sort order of the product list; changing it keeps every applied filter. */
export function SortSelect({ value, onChange }: SortSelectProps) {
  const { t } = useTranslation('catalog')
  const id = useId()
  return (
    <Field>
      <Label htmlFor={id}>{t('discovery.sort.label')}</Label>
      <Select
        id={id}
        value={value}
        onChange={(event) => {
          const sort = sortSchema.safeParse(event.target.value)
          if (sort.success) onChange(sort.data)
        }}
      >
        {DISCOVERY_SORTS.map((sort) => (
          <option key={sort} value={sort}>
            {t(`discovery.sort.${sort}`)}
          </option>
        ))}
      </Select>
    </Field>
  )
}
