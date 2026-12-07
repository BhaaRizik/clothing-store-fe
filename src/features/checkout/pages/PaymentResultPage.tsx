import { useQueryClient } from '@tanstack/react-query'
import { useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useNavigate, useParams } from 'react-router'
import { clearCompletedCart } from '@/features/cart'
import { rememberOrderAccess } from '@/features/orders'
import { isNotFoundError } from '@/shared/api/apiError'
import { ErrorState } from '@/shared/components/ErrorState'
import { LoadingState } from '@/shared/components/LoadingState'
import { StateMessage } from '@/shared/components/StateMessage'
import { Button, ButtonLink } from '@/shared/components/ui/Button'
import { isFinalPaymentStatus, usePaymentStatus } from '../hooks/usePaymentStatus'
import type { PaymentStatus } from '../types/checkout'
import { paymentTokenStore } from '../utils/paymentTokenStorage'

/** How long the page keeps polling a pending payment before asking the customer to check again. */
export const PAYMENT_POLL_TIMEOUT_MS = 60_000

type Outcome = Exclude<PaymentStatus, 'PENDING' | 'SUCCEEDED'>

const OUTCOME_COPY = {
  FAILED: { title: 'result.failedTitle', description: 'result.failedDescription', action: 'result.tryAgain', to: '/checkout' },
  CANCELLED: {
    title: 'result.cancelledTitle',
    description: 'result.cancelledDescription',
    action: 'result.backToCheckout',
    to: '/checkout',
  },
  EXPIRED: { title: 'result.expiredTitle', description: 'result.expiredDescription', action: 'result.backToCheckout', to: '/checkout' },
  REFUNDED: { title: 'result.refundedTitle', description: 'result.refundedDescription', action: 'result.goToCart', to: '/cart' },
} as const satisfies Record<Outcome, { title: string; description: string; action: string; to: string }>

/**
 * Where the payment provider sends the customer back. The payment's status is read from the backend (never from the
 * redirect itself) and polled until final. Only a backend-confirmed success opens the order; the cart is then cleared.
 */
export function PaymentResultPage() {
  const { paymentId = '' } = useParams()
  const { t } = useTranslation('checkout')
  const { t: tCommon } = useTranslation('common')
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  const [accessToken] = useState(() => paymentTokenStore.read(paymentId))
  const [attempt, setAttempt] = useState(0)
  const [timedOut, setTimedOut] = useState(false)
  const status = usePaymentStatus(paymentId, accessToken, !timedOut)
  const payment = status.data
  const final = isFinalPaymentStatus(payment)

  useEffect(() => {
    if (!accessToken) return
    const timer = window.setTimeout(() => setTimedOut(true), PAYMENT_POLL_TIMEOUT_MS)
    return () => window.clearTimeout(timer)
  }, [accessToken, attempt])

  const orderNumber = payment?.status === 'SUCCEEDED' ? payment.orderNumber : null
  const orderAccessToken = payment?.status === 'SUCCEEDED' ? payment.orderAccessToken : null

  useEffect(() => {
    if (!orderNumber || !orderAccessToken) return
    rememberOrderAccess(orderNumber, orderAccessToken)
    clearCompletedCart(queryClient)
    paymentTokenStore.remove(paymentId)
    void navigate(`/orders/${encodeURIComponent(orderNumber)}`, { replace: true })
  }, [orderNumber, orderAccessToken, paymentId, queryClient, navigate])

  const checkAgain = () => {
    setTimedOut(false)
    setAttempt((value) => value + 1)
    void status.refetch()
  }

  const missing = (
    <StateMessage
      titleAs="h1"
      role="alert"
      title={t('result.missingTitle')}
      description={t('result.missingDescription')}
      actions={<ButtonLink to="/cart">{t('result.goToCart')}</ButtonLink>}
    />
  )

  const slow = (
    <StateMessage
      titleAs="h1"
      role="status"
      title={t('result.slowTitle')}
      description={t('result.slowDescription')}
      actions={<Button onClick={checkAgain}>{t('result.checkAgain')}</Button>}
    />
  )

  const content = (() => {
    if (!accessToken) return missing
    if (status.isError && !payment) {
      if (isNotFoundError(status.error)) return missing
      return <ErrorState titleAs="h1" title={t('result.errorTitle')} error={status.error} onRetry={checkAgain} />
    }
    if (payment && final) {
      if (payment.status === 'SUCCEEDED') return <LoadingState label={t('result.confirmed')} />
      if (!Object.hasOwn(OUTCOME_COPY, payment.status)) return slow
      const copy = OUTCOME_COPY[payment.status as Outcome]
      return (
        <StateMessage
          titleAs="h1"
          role="alert"
          title={t(copy.title)}
          description={t(copy.description)}
          actions={<ButtonLink to={copy.to}>{t(copy.action)}</ButtonLink>}
        />
      )
    }
    if (timedOut) return slow
    return (
      <StateMessage titleAs="h1" role="status" title={t('result.processingTitle')} description={t('result.processingDescription')} />
    )
  })()

  return (
    <>
      <title>{tCommon('meta.pageTitle', { page: t('result.pageTitle') })}</title>
      {content}
    </>
  )
}
