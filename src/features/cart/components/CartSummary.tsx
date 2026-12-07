import { useId } from 'react'
import { useTranslation } from 'react-i18next'
import styled from 'styled-components'
import { ButtonLink } from '@/shared/components/ui/Button'
import { useLocaleFormat } from '@/shared/i18n/useLocaleFormat'
import type { CartResponse } from '../types/cart'

const Section = styled.section`
  display: flex;
  flex-direction: column;
  gap: ${({ theme }) => theme.space.sm};
  padding: ${({ theme }) => theme.space.lg};
  border-radius: ${({ theme }) => theme.radii.lg};
  background: ${({ theme }) => theme.colors.surface};
`

const Title = styled.h2`
  font-size: ${({ theme }) => theme.fontSizes.lg};
`

const Rows = styled.dl`
  display: flex;
  flex-direction: column;
  gap: ${({ theme }) => theme.space.xs};
  margin: 0;

  div {
    display: flex;
    justify-content: space-between;
    gap: ${({ theme }) => theme.space.md};
  }

  dd {
    margin: 0;
  }
`

const Subtotal = styled.div`
  font-size: ${({ theme }) => theme.fontSizes.lg};
  font-weight: ${({ theme }) => theme.fontWeights.bold};
`

const CheckoutLink = styled(ButtonLink)`
  margin-top: ${({ theme }) => theme.space.xs};
`

const Note = styled.p`
  font-size: ${({ theme }) => theme.fontSizes.sm};
  color: ${({ theme }) => theme.colors.textMuted};
`

type CartSummaryProps = {
  cart: CartResponse
}

/**
 * Item count, the backend-computed subtotal and the way to checkout. Availability and prices are revalidated by the
 * checkout page, which blocks payment while an item is unavailable.
 */
export function CartSummary({ cart }: CartSummaryProps) {
  const titleId = useId()
  const { t } = useTranslation('cart')
  const { formatMoney, formatNumber } = useLocaleFormat()
  const hasExcluded = cart.items.some((item) => item.status === 'UNAVAILABLE')

  return (
    <Section aria-labelledby={titleId}>
      <Title id={titleId}>{t('summary.title')}</Title>
      <Rows>
        <div>
          <dt>{t('summary.items')}</dt>
          <dd>{formatNumber(cart.itemCount)}</dd>
        </div>
        <Subtotal>
          <dt>{t('summary.subtotal')}</dt>
          <dd>{formatMoney(cart.subtotal)}</dd>
        </Subtotal>
      </Rows>
      {hasExcluded && <Note>{t('summary.excludedNote')}</Note>}
      <Note>{t('summary.shippingNote')}</Note>
      <CheckoutLink to="/checkout">{t('summary.checkout')}</CheckoutLink>
    </Section>
  )
}
