import { useId, useState, type FormEvent } from 'react'
import { useTranslation } from 'react-i18next'
import styled from 'styled-components'
import { describeError } from '@/shared/api/errorCopy'
import { Button } from '@/shared/components/ui/Button'
import { Input } from '@/shared/components/ui/FormField'
import { useLocaleFormat } from '@/shared/i18n/useLocaleFormat'
import { currentStockOf, isStockConflict, useUpdateStock } from '../hooks/useUpdateStock'
import { wholeNumberSchema } from '../schemas/fieldRules'
import type { AdminVariant } from '../types/adminCatalog'

const Form = styled.form`
  display: flex;
  flex-direction: column;
  gap: ${({ theme }) => theme.space.xxs};
  min-width: 12rem;
`

const Row = styled.div`
  display: flex;
  align-items: center;
  gap: ${({ theme }) => theme.space.xs};

  input {
    width: 6rem;
  }
`

const Message = styled.p<{ $tone: 'danger' | 'neutral' }>`
  max-width: 18rem;
  font-size: ${({ theme }) => theme.fontSizes.sm};
  color: ${({ theme, $tone }) => ($tone === 'danger' ? theme.colors.danger : theme.colors.textMuted)};
  white-space: normal;
`

type Outcome = { kind: 'saved' } | { kind: 'invalid' } | { kind: 'conflict'; current: number | null } | { kind: 'failed'; error: unknown }

type StockEditorProps = {
  productId: string
  variant: AdminVariant
  /** The variant's label (SKU, size, color) for the field's accessible name. */
  label: string
}

/**
 * A variant's stock: the field starts at the stock shown and is sent together with it (`expectedStockQuantity`), so
 * a change made meanwhile (another admin, or an order) is never overwritten. On 409 STOCK_CONFLICT the product is
 * reloaded, the field is refilled with the current stock and the admin is asked to check it and save again.
 */
export function StockEditor({ productId, variant, label }: StockEditorProps) {
  const { t } = useTranslation('adminCatalog')
  const { t: tCommon } = useTranslation('common')
  const { formatNumber } = useLocaleFormat()
  const id = useId()
  const update = useUpdateStock(productId)
  // Null while the field shows the server's stock; the admin's text once they type.
  const [draft, setDraft] = useState<string | null>(null)
  const [outcome, setOutcome] = useState<Outcome | null>(null)
  // After a conflict the backend's current stock is expected, even before the reload has arrived.
  const [conflictStock, setConflictStock] = useState<{ current: number; seen: number } | null>(null)
  const shown = conflictStock && conflictStock.seen === variant.stockQuantity ? conflictStock.current : variant.stockQuantity
  const value = draft ?? String(shown)

  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (update.isPending) return
    const parsed = wholeNumberSchema.safeParse(value)
    if (!parsed.success) {
      setOutcome({ kind: 'invalid' })
      return
    }
    setOutcome(null)
    update.mutate(
      { variantId: variant.id, body: { stockQuantity: parsed.data, expectedStockQuantity: shown } },
      {
        onSuccess: () => {
          setDraft(null)
          setConflictStock(null)
          setOutcome({ kind: 'saved' })
        },
        onError: (error) => {
          if (!isStockConflict(error)) {
            setOutcome({ kind: 'failed', error })
            return
          }
          const current = currentStockOf(error)
          // The product was reloaded before this runs; the backend's value wins if the reload did not show it yet.
          if (current !== null) setConflictStock({ current, seen: variant.stockQuantity })
          setDraft(null)
          setOutcome({ kind: 'conflict', current })
        },
      },
    )
  }

  const message = (() => {
    switch (outcome?.kind) {
      case 'saved':
        return { tone: 'neutral' as const, text: t('stock.saved', { stock: formatNumber(shown) }) }
      case 'invalid':
        return { tone: 'danger' as const, text: t('validation.wholeNumberInvalid') }
      case 'conflict':
        return { tone: 'danger' as const, text: t('stock.conflict', { stock: formatNumber(outcome.current ?? shown) }) }
      case 'failed':
        return { tone: 'danger' as const, text: `${t('stock.failed')} ${describeError(outcome.error, tCommon).description}` }
      default:
        return null
    }
  })()

  return (
    <Form noValidate onSubmit={submit}>
      <Row>
        <Input
          id={`${id}-stock`}
          type="text"
          inputMode="numeric"
          dir="ltr"
          autoComplete="off"
          aria-label={t('stock.field', { name: label })}
          aria-invalid={outcome?.kind === 'invalid' || undefined}
          aria-describedby={message ? `${id}-message` : undefined}
          value={value}
          onChange={(event) => {
            setDraft(event.target.value)
            if (outcome?.kind === 'saved') setOutcome(null)
          }}
        />
        <Button type="submit" variant="secondary" disabled={update.isPending} aria-busy={update.isPending || undefined} aria-label={t('stock.saveItem', { name: label })}>
          {t('stock.save')}
        </Button>
      </Row>
      <div role="status">
        {message?.tone === 'neutral' && (
          <Message id={`${id}-message`} $tone="neutral">
            {message.text}
          </Message>
        )}
      </div>
      {message?.tone === 'danger' && (
        <Message id={`${id}-message`} $tone="danger" role="alert">
          {message.text}
        </Message>
      )}
    </Form>
  )
}
