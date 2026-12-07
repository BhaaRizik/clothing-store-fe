import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useParams } from 'react-router'
import styled from 'styled-components'
import { isApiError, isNotFoundError } from '@/shared/api/apiError'
import { describeError } from '@/shared/api/errorCopy'
import { ErrorState } from '@/shared/components/ErrorState'
import { LoadingState } from '@/shared/components/LoadingState'
import { StateMessage } from '@/shared/components/StateMessage'
import { Button, ButtonLink } from '@/shared/components/ui/Button'
import { useLocaleFormat } from '@/shared/i18n/useLocaleFormat'
import { media } from '@/shared/theme/theme'
import { useFollowRedirect } from '../hooks/useFollowRedirect'
import { useCompleteMockPayment, useMockPayment } from '../hooks/useMockPayment'
import type { MockPaymentOutcome } from '../types/checkout'

const Card = styled.section`
  width: 100%;
  max-width: 480px;
  margin: 0 auto;
  display: flex;
  flex-direction: column;
  gap: ${({ theme }) => theme.space.lg};

  ${media.sm} {
    padding: ${({ theme }) => theme.space.xl};
    border: 1px solid ${({ theme }) => theme.colors.border};
    border-radius: ${({ theme }) => theme.radii.lg};
    box-shadow: ${({ theme }) => theme.shadows.card};
  }
`

const Title = styled.h1`
  font-size: ${({ theme }) => theme.fontSizes.xxl};
  line-height: ${({ theme }) => theme.lineHeights.tight};
`

const SimulationNotice = styled.p`
  padding: ${({ theme }) => `${theme.space.sm} ${theme.space.md}`};
  border: 2px dashed ${({ theme }) => theme.colors.text};
  border-radius: ${({ theme }) => theme.radii.md};
  background: ${({ theme }) => theme.colors.surface};
  font-weight: ${({ theme }) => theme.fontWeights.bold};
`

const AmountRow = styled.dl`
  display: flex;
  justify-content: space-between;
  align-items: baseline;
  gap: ${({ theme }) => theme.space.md};
  margin: 0;

  dd {
    margin: 0;
    font-size: ${({ theme }) => theme.fontSizes.xl};
    font-weight: ${({ theme }) => theme.fontWeights.bold};
  }
`

const Actions = styled.div`
  display: flex;
  flex-direction: column;
  gap: ${({ theme }) => theme.space.sm};
`

const Alert = styled.p`
  color: ${({ theme }) => theme.colors.danger};
  font-weight: ${({ theme }) => theme.fontWeights.medium};
`

const isExpired = (error: unknown) => isApiError(error) && error.code === 'PAYMENT_EXPIRED'

/**
 * The page of the simulated payment provider (active while the backend uses its mock provider): the customer decides
 * the outcome, and is sent back to the store's result page. No card data is asked for.
 */
export function MockPaymentPage() {
  const { providerPaymentId = '' } = useParams()
  const { t } = useTranslation('checkout')
  const { t: tCommon } = useTranslation('common')
  const { formatMoney } = useLocaleFormat()
  const payment = useMockPayment(providerPaymentId)
  const complete = useCompleteMockPayment(providerPaymentId)
  const followRedirect = useFollowRedirect()
  const [leaving, setLeaving] = useState(false)
  const [redirectFailed, setRedirectFailed] = useState(false)

  const choose = (outcome: MockPaymentOutcome) => {
    if (complete.isPending || leaving) return
    setRedirectFailed(false)
    complete.mutate(outcome, {
      onSuccess: ({ returnUrl }) => {
        setLeaving(true)
        if (!followRedirect(returnUrl)) {
          setLeaving(false)
          setRedirectFailed(true)
        }
      },
    })
  }

  const expiredState = (
    <StateMessage
      titleAs="h1"
      role="alert"
      title={t('mockPayment.expiredTitle')}
      description={t('mockPayment.expiredDescription')}
      actions={<ButtonLink to="/checkout">{t('mockPayment.backToCheckout')}</ButtonLink>}
    />
  )

  const content = (() => {
    if (payment.isPending) return <LoadingState label={t('mockPayment.loading')} />
    if (payment.isError) {
      if (isNotFoundError(payment.error)) {
        return (
          <StateMessage
            titleAs="h1"
            title={t('mockPayment.notFoundTitle')}
            description={t('mockPayment.notFoundDescription')}
            actions={<ButtonLink to="/cart">{t('mockPayment.goToCart')}</ButtonLink>}
          />
        )
      }
      if (isExpired(payment.error)) return expiredState
      return <ErrorState titleAs="h1" title={t('mockPayment.error')} error={payment.error} onRetry={() => void payment.refetch()} />
    }
    if (isExpired(complete.error) || payment.data.status === 'EXPIRED') return expiredState
    if (payment.data.status !== 'PENDING' && !leaving) {
      return (
        <StateMessage
          titleAs="h1"
          title={t('mockPayment.completedTitle')}
          description={t('mockPayment.completedDescription')}
          actions={<ButtonLink to="/cart">{t('mockPayment.goToCart')}</ButtonLink>}
        />
      )
    }

    const busy = complete.isPending || leaving
    const failure = redirectFailed
      ? t('mockPayment.completeFailed')
      : complete.error
        ? `${t('mockPayment.completeFailed')} ${describeError(complete.error, tCommon).description}`
        : null

    return (
      <Card aria-labelledby="mock-payment-title" aria-busy={busy}>
        <Title id="mock-payment-title">{t('mockPayment.title')}</Title>
        <SimulationNotice>{t('mockPayment.notice')}</SimulationNotice>
        <AmountRow>
          <dt>{t('mockPayment.amount')}</dt>
          <dd>{formatMoney(payment.data.amount)}</dd>
        </AmountRow>
        <div role="status">{busy && t('mockPayment.processing')}</div>
        {failure && <Alert role="alert">{failure}</Alert>}
        <Actions>
          <Button disabled={busy} onClick={() => choose('SUCCEEDED')}>
            {t('mockPayment.pay')}
          </Button>
          <Button variant="secondary" disabled={busy} onClick={() => choose('FAILED')}>
            {t('mockPayment.decline')}
          </Button>
          <Button variant="secondary" disabled={busy} onClick={() => choose('CANCELLED')}>
            {t('mockPayment.cancel')}
          </Button>
        </Actions>
      </Card>
    )
  })()

  return (
    <>
      <title>{tCommon('meta.pageTitle', { page: t('mockPayment.pageTitle') })}</title>
      {content}
    </>
  )
}
