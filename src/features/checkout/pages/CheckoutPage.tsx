import { useCallback, useEffect, useRef } from 'react'
import { useTranslation } from 'react-i18next'
import { useNavigate } from 'react-router'
import styled from 'styled-components'
import { customerSessionStore, signInPath, useCustomerProfile, useCustomerSession } from '@/features/auth'
import { useCart } from '@/features/cart'
import { ErrorState } from '@/shared/components/ErrorState'
import { LoadingState } from '@/shared/components/LoadingState'
import { StateMessage } from '@/shared/components/StateMessage'
import { ButtonLink } from '@/shared/components/ui/Button'
import { PageTitle } from '@/shared/components/ui/PageTitle'
import { CheckoutEmptyState } from '../components/CheckoutEmptyState'
import { CheckoutForm } from '../components/CheckoutForm'
import { useCheckoutOptions } from '../hooks/useCheckoutOptions'

const Header = styled.div`
  margin-bottom: ${({ theme }) => theme.space.lg};
`

export function CheckoutPage() {
  const { t } = useTranslation('checkout')
  const { t: tCommon } = useTranslation('common')
  const { cart, error: cartError, isLoading: cartLoading, isError: cartFailed, refetch: refetchCart } = useCart()
  const options = useCheckoutOptions()
  const reloadCart = useCallback(() => void refetchCart(), [refetchCart])
  const navigate = useNavigate()
  const session = useCustomerSession()
  const profile = useCustomerProfile()
  const hadSession = useRef(false)

  // The backend rejected the customer's token while checkout was open (`GET /account/me` or the payment answered 401,
  // which ended the session): sign in again, then return here. A guest arriving here later is not redirected.
  useEffect(() => {
    if (session) {
      hadSession.current = true
      return
    }
    if (hadSession.current && customerSessionStore.wasRejected()) void navigate(signInPath('/checkout'), { replace: true })
  }, [session, navigate])

  const content = (() => {
    if (cartLoading) return <LoadingState label={t('page.loading')} />
    if (!cart && cartFailed) {
      return <ErrorState title={t('page.cartError')} error={cartError} onRetry={reloadCart} />
    }
    if (!cart || cart.items.length === 0) return <CheckoutEmptyState />
    if (options.isPending || (session && profile.isPending)) return <LoadingState label={t('page.loading')} />
    if (options.isError) {
      return <ErrorState title={t('page.optionsError')} error={options.error} onRetry={() => void options.refetch()} />
    }
    if (options.data.fulfillmentMethods.length === 0) {
      return (
        <StateMessage
          title={t('page.unavailableTitle')}
          description={t('page.unavailableDescription')}
          actions={<ButtonLink to="/cart">{t('page.backToCart')}</ButtonLink>}
        />
      )
    }
    // Prefill is a convenience: if the profile cannot be loaded (other than 401) the customer fills the form in.
    const contactDefaults = session && profile.data
      ? { fullName: profile.data.fullName, email: profile.data.email, phone: profile.data.phone ?? '' }
      : undefined
    return <CheckoutForm cartId={cart.id} options={options.data} onCartGone={reloadCart} contactDefaults={contactDefaults} />
  })()

  return (
    <>
      <title>{tCommon('meta.pageTitle', { page: t('page.pageTitle') })}</title>
      <Header>
        <PageTitle>{t('page.title')}</PageTitle>
      </Header>
      {content}
    </>
  )
}
