import { zodResolver } from '@hookform/resolvers/zod'
import { useId } from 'react'
import { useForm, type FieldError } from 'react-hook-form'
import { useTranslation } from 'react-i18next'
import styled from 'styled-components'
import { Button } from '@/shared/components/ui/Button'
import { media } from '@/shared/theme/theme'
import { useOrderLabels } from '../hooks/useOrderLabels'
import {
  isFilterValidationKey,
  orderFiltersSchema,
  type OrderFilters,
  type OrderFiltersInput,
} from '../schemas/orderFiltersSchema'
import { clearedFilters } from '../utils/orderListSearch'
import { FULFILLMENT_METHODS, FULFILLMENT_STATUSES, ORDER_SORTS } from '../types/adminOrder'
import { Field, FieldMessage, Hint, Input, Label, Panel, PanelTitle, Select } from './styles'

const Form = styled.form`
  display: grid;
  gap: ${({ theme }) => theme.space.md};
  grid-template-columns: minmax(0, 1fr);

  ${media.sm} {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }

  ${media.lg} {
    grid-template-columns: repeat(3, minmax(0, 1fr));
  }
`

const Actions = styled.div`
  display: flex;
  flex-wrap: wrap;
  gap: ${({ theme }) => theme.space.sm};
  grid-column: 1 / -1;
`

type OrderFiltersFormProps = {
  /** The applied filters (from the URL); the form starts from them. */
  filters: OrderFilters
  onApply: (filters: OrderFilters) => void
  onClear: () => void
}

/** Filters of the order list, validated before anything is requested; applying them updates the URL. */
export function OrderFiltersForm({ filters, onApply, onClear }: OrderFiltersFormProps) {
  const { t } = useTranslation('adminOrders')
  const labels = useOrderLabels()
  const titleId = useId()
  const ids = {
    status: useId(),
    method: useId(),
    orderNumber: useId(),
    from: useId(),
    to: useId(),
    sort: useId(),
  }
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<OrderFiltersInput, unknown, OrderFilters>({
    resolver: zodResolver(orderFiltersSchema),
    defaultValues: filters,
    shouldFocusError: true,
  })

  const message = (error: FieldError | undefined): string | null =>
    error && isFilterValidationKey(error.message) ? t(`filters.validation.${error.message}`) : null

  const orderNumberError = message(errors.orderNumber)
  const fromError = message(errors.from)
  const toError = message(errors.to)
  const describedBy = (id: string, error: string | null, hint?: string) =>
    [hint, error ? `${id}-error` : undefined].filter(Boolean).join(' ') || undefined

  return (
    <Panel aria-labelledby={titleId}>
      <PanelTitle id={titleId}>{t('filters.title')}</PanelTitle>
      <Form noValidate onSubmit={(event) => void handleSubmit(onApply)(event)}>
        <Field>
          <Label htmlFor={ids.status}>{t('filters.status')}</Label>
          <Select id={ids.status} {...register('status')}>
            <option value="">{t('filters.any')}</option>
            {FULFILLMENT_STATUSES.map((status) => (
              <option key={status} value={status}>
                {labels.status(status)}
              </option>
            ))}
          </Select>
        </Field>

        <Field>
          <Label htmlFor={ids.method}>{t('filters.method')}</Label>
          <Select id={ids.method} {...register('method')}>
            <option value="">{t('filters.any')}</option>
            {FULFILLMENT_METHODS.map((method) => (
              <option key={method} value={method}>
                {labels.method(method)}
              </option>
            ))}
          </Select>
        </Field>

        <Field>
          <Label htmlFor={ids.orderNumber}>{t('filters.orderNumber')}</Label>
          <Input
            id={ids.orderNumber}
            type="text"
            dir="ltr"
            autoComplete="off"
            spellCheck={false}
            aria-invalid={orderNumberError ? true : undefined}
            aria-describedby={describedBy(ids.orderNumber, orderNumberError, `${ids.orderNumber}-hint`)}
            {...register('orderNumber')}
          />
          <Hint id={`${ids.orderNumber}-hint`}>{t('filters.orderNumberHint')}</Hint>
          {orderNumberError && <FieldMessage id={`${ids.orderNumber}-error`}>{orderNumberError}</FieldMessage>}
        </Field>

        <Field>
          <Label htmlFor={ids.from}>{t('filters.from')}</Label>
          <Input
            id={ids.from}
            type="date"
            aria-invalid={fromError ? true : undefined}
            aria-describedby={describedBy(ids.from, fromError)}
            {...register('from')}
          />
          {fromError && <FieldMessage id={`${ids.from}-error`}>{fromError}</FieldMessage>}
        </Field>

        <Field>
          <Label htmlFor={ids.to}>{t('filters.to')}</Label>
          <Input
            id={ids.to}
            type="date"
            aria-invalid={toError ? true : undefined}
            aria-describedby={describedBy(ids.to, toError)}
            {...register('to')}
          />
          {toError && <FieldMessage id={`${ids.to}-error`}>{toError}</FieldMessage>}
        </Field>

        <Field>
          <Label htmlFor={ids.sort}>{t('filters.sort')}</Label>
          <Select id={ids.sort} {...register('sort')}>
            {ORDER_SORTS.map((sort) => (
              <option key={sort} value={sort}>
                {labels.sort(sort)}
              </option>
            ))}
          </Select>
        </Field>

        <Actions>
          <Button type="submit">{t('filters.apply')}</Button>
          <Button
            variant="secondary"
            onClick={() => {
              reset(clearedFilters(filters))
              onClear()
            }}
          >
            {t('filters.clear')}
          </Button>
        </Actions>
      </Form>
    </Panel>
  )
}
