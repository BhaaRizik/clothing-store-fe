import type { UseFormRegisterReturn } from 'react-hook-form'
import { useTranslation } from 'react-i18next'
import styled from 'styled-components'
import { useLocaleFormat } from '@/shared/i18n/useLocaleFormat'
import type { FulfillmentMethod, FulfillmentOption } from '../types/checkout'
import { FieldMessage, Fieldset, Legend } from '@/shared/components/ui/FormField'

const Options = styled.div`
  display: grid;
  gap: ${({ theme }) => theme.space.sm};
`

const Option = styled.label`
  display: flex;
  align-items: center;
  gap: ${({ theme }) => theme.space.sm};
  min-height: 44px;
  padding: ${({ theme }) => `${theme.space.sm} ${theme.space.md}`};
  border: 1px solid ${({ theme }) => theme.colors.border};
  border-radius: ${({ theme }) => theme.radii.md};
  cursor: pointer;

  &:has(input:checked) {
    border-color: ${({ theme }) => theme.colors.text};
    background: ${({ theme }) => theme.colors.surface};
  }

  &:has(input:focus-visible) {
    outline: 3px solid ${({ theme }) => theme.colors.focus};
    outline-offset: 2px;
  }

  input {
    width: 1.25rem;
    height: 1.25rem;
    margin: 0;
    accent-color: ${({ theme }) => theme.colors.primary};
  }
`

const Name = styled.span`
  flex: 1;
  font-weight: ${({ theme }) => theme.fontWeights.medium};
`

const Instructions = styled.p`
  padding: ${({ theme }) => `${theme.space.sm} ${theme.space.md}`};
  background: ${({ theme }) => theme.colors.surface};
  border-inline-start: 3px solid ${({ theme }) => theme.colors.border};
  border-radius: ${({ theme }) => theme.radii.sm};
  white-space: pre-line;
`

const isFree = (amount: string) => Number(amount) === 0

type FulfillmentOptionsProps = {
  options: FulfillmentOption[]
  selected: FulfillmentMethod | undefined
  registration: UseFormRegisterReturn<'fulfillmentMethod'>
  error: string | null
  errorId: string
}

/** The store's enabled fulfillment methods as a radio group, with each fee and the chosen method's instructions. */
export function FulfillmentOptions({ options, selected, registration, error, errorId }: FulfillmentOptionsProps) {
  const { t } = useTranslation('checkout')
  const { formatMoney } = useLocaleFormat()
  const instructions = options.find((option) => option.method === selected)?.instructions?.trim()

  return (
    <Fieldset aria-describedby={error ? errorId : undefined} aria-invalid={error ? true : undefined}>
      <Legend>{t('fulfillment.legend')}</Legend>
      <Options>
        {options.map(({ method, fee }) => (
          <Option key={method}>
            <input type="radio" value={method} {...registration} />
            <Name>{t(`fulfillment.method.${method}`)}</Name>
            <span>{isFree(fee.amount) ? t('fulfillment.free') : formatMoney(fee)}</span>
          </Option>
        ))}
      </Options>
      {error && <FieldMessage id={errorId}>{error}</FieldMessage>}
      {instructions && (
        <Instructions aria-live="polite">
          <strong>{t(`fulfillment.instructions.${selected ?? 'PICKUP'}`)}</strong> <bdi>{instructions}</bdi>
        </Instructions>
      )}
    </Fieldset>
  )
}
