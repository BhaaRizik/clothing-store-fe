import { useRef } from 'react'
import { useTranslation } from 'react-i18next'
import styled from 'styled-components'
import { ErrorState } from '@/shared/components/ErrorState'
import { LoadingState } from '@/shared/components/LoadingState'
import { RefreshErrorNotice } from '@/shared/components/RefreshErrorNotice'
import { StateMessage } from '@/shared/components/StateMessage'
import { ButtonLink } from '@/shared/components/ui/Button'
import { PageTitle } from '@/shared/components/ui/PageTitle'
import { media } from '@/shared/theme/theme'
import { CartItemRow } from '../components/CartItemRow'
import { CartSummary } from '../components/CartSummary'
import { useCart } from '../hooks/useCart'

const Header = styled.div`
  margin-bottom: ${({ theme }) => theme.space.lg};

  h1:focus {
    outline: none;
  }
`

const Layout = styled.div`
  display: grid;
  gap: ${({ theme }) => theme.space.xl};

  ${media.lg} {
    grid-template-columns: minmax(0, 2fr) minmax(0, 1fr);
    align-items: start;
  }
`

const Lines = styled.ul`
  list-style: none;
  margin: 0;
  padding: 0;
  border-top: 1px solid ${({ theme }) => theme.colors.border};
`

export function CartPage() {
  const { cart, error, isLoading, isError, isRefetchError, refetch } = useCart()
  const titleRef = useRef<HTMLHeadingElement>(null)
  const { t } = useTranslation('cart')
  const { t: tCommon } = useTranslation('common')

  if (isLoading) return <LoadingState label={t('page.loading')} />
  if (!cart && isError) {
    return <ErrorState titleAs="h1" title={t('page.error')} error={error} onRetry={() => void refetch()} />
  }

  const empty = !cart || cart.items.length === 0

  return (
    <>
      <title>{tCommon('meta.pageTitle', { page: t('page.pageTitle') })}</title>
      <Header>
        {/* Focus target after a removal, so keyboard focus isn't lost with the removed line. */}
        <PageTitle ref={titleRef} tabIndex={-1}>
          {t('page.title')}
        </PageTitle>
      </Header>
      {isRefetchError && <RefreshErrorNotice />}
      {empty ? (
        <StateMessage
          title={t('page.emptyTitle')}
          description={t('page.emptyDescription')}
          actions={<ButtonLink to="/categories">{t('page.continueShopping')}</ButtonLink>}
        />
      ) : (
        <Layout>
          <Lines aria-label={t('page.items')}>
            {cart.items.map((item) => (
              <CartItemRow
                key={item.variantId}
                item={item}
                cartId={cart.id}
                maxItemQuantity={cart.maxItemQuantity}
                onRemoved={() => titleRef.current?.focus()}
              />
            ))}
          </Lines>
          <CartSummary cart={cart} />
        </Layout>
      )}
    </>
  )
}
