import { useId, useRef, useState, type FormEvent } from 'react'
import { useTranslation } from 'react-i18next'
import styled from 'styled-components'
import { FieldHint, FieldMessage, Input } from '@/shared/components/ui/FormField'
import { Button } from '@/shared/components/ui/Button'
import { useLocaleFormat } from '@/shared/i18n/useLocaleFormat'
import { isPriceValidationKey, priceRangeSchema, type PriceRange, type PriceValidationKey } from '../schemas/discoverySearchSchema'
import type { ProductFilterOptions } from '../types/product'
import { FilterFieldset, FilterLegend } from './filterStyles'

const Inputs = styled.div`
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: ${({ theme }) => theme.space.sm};
`

const Field = styled.div`
  display: flex;
  flex-direction: column;
  gap: ${({ theme }) => theme.space.xxs};
  min-width: 0;
`

const Label = styled.label`
  font-size: ${({ theme }) => theme.fontSizes.sm};
  font-weight: ${({ theme }) => theme.fontWeights.medium};
`

type PriceField = keyof PriceRange
type Errors = Partial<Record<PriceField, PriceValidationKey>>

type PriceRangeFilterProps = {
  /** The applied bounds (from the URL); the inputs start from them. */
  minPrice: string
  maxPrice: string
  /** Lowest and highest displayed price of the products in scope, shown as guidance. */
  range: ProductFilterOptions['priceRange'] | undefined
  onApply: (range: PriceRange) => void
}

/**
 * Minimum/maximum displayed price, applied explicitly (button or Enter) rather than on every keystroke. A range
 * with the minimum above the maximum is blocked here, before anything is requested.
 */
export function PriceRangeFilter({ minPrice, maxPrice, range, onApply }: PriceRangeFilterProps) {
  const { t } = useTranslation('catalog')
  const { formatMoney } = useLocaleFormat()
  const ids = { min: useId(), max: useId(), hint: useId(), error: useId() }
  const [draft, setDraft] = useState<PriceRange>({ minPrice, maxPrice })
  const [errors, setErrors] = useState<Errors>({})
  const inputs = { minPrice: useRef<HTMLInputElement>(null), maxPrice: useRef<HTMLInputElement>(null) }

  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    const result = priceRangeSchema.safeParse(draft)
    if (result.success) {
      setErrors({})
      onApply(result.data)
      return
    }
    const next: Errors = {}
    for (const issue of result.error.issues) {
      const field = issue.path[0]
      if ((field === 'minPrice' || field === 'maxPrice') && isPriceValidationKey(issue.message)) next[field] = issue.message
    }
    setErrors(next)
    inputs[next.minPrice ? 'minPrice' : 'maxPrice'].current?.focus()
  }

  // One message for the range; it describes every field it concerns.
  const message = errors.minPrice ?? errors.maxPrice
  const describedBy = (field: PriceField) =>
    [range ? ids.hint : null, errors[field] || (message === 'rangeInvalid') ? ids.error : null].filter(Boolean).join(' ') ||
    undefined
  const invalid = (field: PriceField) => (errors[field] || message === 'rangeInvalid' ? true : undefined)

  const control = (field: PriceField, id: string, label: string, placeholder: string | undefined) => (
    <Field>
      <Label htmlFor={id}>{label}</Label>
      <Input
        ref={inputs[field]}
        id={id}
        type="number"
        inputMode="decimal"
        min={0}
        step="any"
        dir="ltr"
        placeholder={placeholder}
        value={draft[field]}
        aria-invalid={invalid(field)}
        aria-describedby={describedBy(field)}
        onChange={(event) => setDraft((current) => ({ ...current, [field]: event.target.value }))}
      />
    </Field>
  )

  return (
    <form noValidate onSubmit={submit}>
      <FilterFieldset>
        <FilterLegend>{t('discovery.price.legend')}</FilterLegend>
        <Inputs>
          {control('minPrice', ids.min, t('discovery.price.min'), range?.min.amount)}
          {control('maxPrice', ids.max, t('discovery.price.max'), range?.max.amount)}
        </Inputs>
        {range && (
          <FieldHint id={ids.hint}>
            {t('discovery.price.rangeHint', { min: formatMoney(range.min), max: formatMoney(range.max) })}
          </FieldHint>
        )}
        {message && <FieldMessage id={ids.error}>{t(`discovery.price.${message}`)}</FieldMessage>}
        <Button type="submit" variant="secondary">
          {t('discovery.price.apply')}
        </Button>
      </FilterFieldset>
    </form>
  )
}
