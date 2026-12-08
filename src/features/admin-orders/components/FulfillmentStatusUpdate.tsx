import { useEffect, useId, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import styled from 'styled-components'
import { isApiError } from '@/shared/api/apiError'
import { describeError } from '@/shared/api/errorCopy'
import { Button } from '@/shared/components/ui/Button'
import { useOrderLabels } from '../hooks/useOrderLabels'
import { useUpdateFulfillmentStatus } from '../hooks/useUpdateFulfillmentStatus'
import type { AdminOrderDetails, FulfillmentStatus } from '../types/adminOrder'
import { FulfillmentStatusBadge } from './StatusBadge'
import { Field, Label, Notice, Panel, PanelTitle, Rows, Select } from './styles'

const Form = styled.form`
  display: flex;
  flex-direction: column;
  gap: ${({ theme }) => theme.space.sm};
`

const Confirm = styled.div`
  display: flex;
  flex-direction: column;
  gap: ${({ theme }) => theme.space.sm};
  padding: ${({ theme }) => theme.space.md};
  border: 1px solid ${({ theme }) => theme.colors.text};
  border-radius: ${({ theme }) => theme.radii.md};
  background: ${({ theme }) => theme.colors.background};
`

const ConfirmTitle = styled.h3`
  font-size: ${({ theme }) => theme.fontSizes.md};

  &:focus {
    outline: none;
  }
`

const Actions = styled.div`
  display: flex;
  flex-wrap: wrap;
  gap: ${({ theme }) => theme.space.sm};
`

const Muted = styled.p`
  color: ${({ theme }) => theme.colors.textMuted};
`

type Outcome =
  | { kind: 'success'; status: FulfillmentStatus }
  | { kind: 'conflict' }
  | { kind: 'notAllowed' }
  | { kind: 'failed'; error: unknown; target: FulfillmentStatus }

function toFailure(error: unknown, target: FulfillmentStatus): Outcome {
  if (isApiError(error) && error.status === 409) {
    if (error.code === 'ORDER_CONFLICT') return { kind: 'conflict' }
    if (error.code === 'ORDER_STATUS_TRANSITION_NOT_ALLOWED') return { kind: 'notAllowed' }
  }
  return { kind: 'failed', error, target }
}

/**
 * The order's fulfillment status and, when the backend allows a next status, a control offering only those
 * statuses. A change is confirmed first and sent with the order's version, so a change made meanwhile by
 * someone else is rejected instead of overwritten.
 */
export function FulfillmentStatusUpdate({ order }: { order: AdminOrderDetails }) {
  const { t } = useTranslation('adminOrders')
  const { t: tCommon } = useTranslation('common')
  const labels = useOrderLabels()
  const update = useUpdateFulfillmentStatus(order.orderNumber)
  const titleId = useId()
  const selectId = useId()
  const confirmTitleId = useId()
  const titleRef = useRef<HTMLHeadingElement>(null)
  const submitRef = useRef<HTMLButtonElement>(null)
  const confirmTitleRef = useRef<HTMLHeadingElement>(null)
  const [choice, setChoice] = useState<FulfillmentStatus | null>(null)
  const [confirming, setConfirming] = useState<FulfillmentStatus | null>(null)
  const [outcome, setOutcome] = useState<Outcome | null>(null)

  const allowed = order.allowedNextStatuses
  // Only a status the backend currently allows can be chosen; after a reload the choice falls back to the first one.
  const selected = choice !== null && allowed.includes(choice) ? choice : (allowed[0] ?? null)
  const pending = update.isPending

  // Set on cancel: the "Update status" button only exists again after the confirm step is gone.
  const focusSubmitNext = useRef(false)

  useEffect(() => {
    if (confirming) {
      confirmTitleRef.current?.focus()
    } else if (focusSubmitNext.current) {
      focusSubmitNext.current = false
      submitRef.current?.focus()
    }
  }, [confirming])

  const send = (target: FulfillmentStatus) => {
    setOutcome(null)
    update.mutate(
      { status: target, version: order.version },
      {
        onSuccess: (updated) => setOutcome({ kind: 'success', status: updated.fulfillmentStatus }),
        onError: (error) => setOutcome(toFailure(error, target)),
        onSettled: () => {
          setConfirming(null)
          // The confirm buttons are gone: keep keyboard focus in this section.
          titleRef.current?.focus()
        },
      },
    )
  }

  const cancel = () => {
    focusSubmitNext.current = true
    setConfirming(null)
  }

  const failureMessage = (value: Exclude<Outcome, { kind: 'success' }>): string => {
    switch (value.kind) {
      case 'conflict':
        return t('statusUpdate.conflict')
      case 'notAllowed':
        return t('statusUpdate.notAllowed')
      case 'failed':
        return `${t('statusUpdate.failed')} ${describeError(value.error, tCommon).description}`
    }
  }

  return (
    <Panel aria-labelledby={titleId}>
      <PanelTitle id={titleId} ref={titleRef} tabIndex={-1}>
        {t('statusUpdate.title')}
      </PanelTitle>
      <Rows>
        <div>
          <dt>{t('statusUpdate.current')}</dt>
          <dd>
            <FulfillmentStatusBadge status={order.fulfillmentStatus} />
          </dd>
        </div>
      </Rows>

      <div role="status">{outcome?.kind === 'success' && <Notice>{t('statusUpdate.success', { status: labels.status(outcome.status) })}</Notice>}</div>
      {outcome && outcome.kind !== 'success' && (
        <div role="alert">
          <Notice $tone="danger">{failureMessage(outcome)}</Notice>
          {outcome.kind === 'failed' && (
            <Actions>
              <Button variant="secondary" disabled={pending} onClick={() => send(outcome.target)}>
                {tCommon('actions.tryAgain')}
              </Button>
            </Actions>
          )}
        </div>
      )}

      {selected === null ? (
        <Muted>{t('statusUpdate.final')}</Muted>
      ) : (
        <Form
          noValidate
          onSubmit={(event) => {
            event.preventDefault()
            setOutcome(null)
            setConfirming(selected)
          }}
        >
          <Field>
            <Label htmlFor={selectId}>{t('statusUpdate.next')}</Label>
            <Select
              id={selectId}
              value={selected}
              disabled={pending || confirming !== null}
              onChange={(event) => {
                const next = allowed.find((status) => status === event.target.value)
                if (next) setChoice(next)
              }}
            >
              {allowed.map((status) => (
                <option key={status} value={status}>
                  {labels.status(status)}
                </option>
              ))}
            </Select>
          </Field>
          {confirming === null ? (
            <Actions>
              <Button ref={submitRef} type="submit" disabled={pending}>
                {t('statusUpdate.submit')}
              </Button>
            </Actions>
          ) : (
            <Confirm role="group" aria-labelledby={confirmTitleId}>
              <ConfirmTitle id={confirmTitleId} ref={confirmTitleRef} tabIndex={-1}>
                {t('statusUpdate.confirmTitle')}
              </ConfirmTitle>
              <p>
                {t('statusUpdate.confirmQuestion', {
                  orderNumber: order.orderNumber,
                  from: labels.status(order.fulfillmentStatus),
                  to: labels.status(confirming),
                })}
              </p>
              <Actions>
                <Button disabled={pending} onClick={() => send(confirming)}>
                  {pending ? t('statusUpdate.updating') : t('statusUpdate.confirm')}
                </Button>
                <Button variant="secondary" disabled={pending} onClick={cancel}>
                  {t('statusUpdate.cancel')}
                </Button>
              </Actions>
            </Confirm>
          )}
        </Form>
      )}
    </Panel>
  )
}
