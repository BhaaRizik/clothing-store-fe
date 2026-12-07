import { useId, type ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import { Link } from 'react-router'
import styled from 'styled-components'
import { ImageWithFallback } from '@/shared/components/ImageWithFallback'
import { useLocaleFormat } from '@/shared/i18n/useLocaleFormat'
import type { CheckoutQuoteResponse, QuoteItem } from '../types/checkout'

const Section = styled.section`
  display: flex;
  flex-direction: column;
  gap: ${({ theme }) => theme.space.md};
  padding: ${({ theme }) => theme.space.lg};
  border-radius: ${({ theme }) => theme.radii.lg};
  background: ${({ theme }) => theme.colors.surface};
`

const Title = styled.h2`
  font-size: ${({ theme }) => theme.fontSizes.lg};
`

const Lines = styled.ul`
  list-style: none;
  margin: 0;
  padding: 0;
  display: flex;
  flex-direction: column;
  gap: ${({ theme }) => theme.space.sm};
`

const Line = styled.li`
  display: grid;
  grid-template-columns: 3.5rem minmax(0, 1fr) auto;
  gap: ${({ theme }) => theme.space.sm};
  align-items: start;
`

const LineBody = styled.div`
  display: flex;
  flex-direction: column;
  gap: ${({ theme }) => theme.space.xxs};
  min-width: 0;
  font-size: ${({ theme }) => theme.fontSizes.sm};
`

const LineName = styled.h3`
  font-size: ${({ theme }) => theme.fontSizes.md};
  overflow-wrap: anywhere;
`

const Muted = styled.p`
  color: ${({ theme }) => theme.colors.textMuted};
`

const Warning = styled.p`
  color: ${({ theme }) => theme.colors.danger};
  font-weight: ${({ theme }) => theme.fontWeights.medium};
`

const Amount = styled.p`
  font-weight: ${({ theme }) => theme.fontWeights.bold};
  white-space: nowrap;
`

const Totals = styled.dl`
  display: flex;
  flex-direction: column;
  gap: ${({ theme }) => theme.space.xs};
  margin: 0;
  padding-top: ${({ theme }) => theme.space.sm};
  border-top: 1px solid ${({ theme }) => theme.colors.border};

  div {
    display: flex;
    justify-content: space-between;
    gap: ${({ theme }) => theme.space.md};
  }

  dd {
    margin: 0;
  }
`

const Total = styled.div`
  font-size: ${({ theme }) => theme.fontSizes.lg};
  font-weight: ${({ theme }) => theme.fontWeights.bold};
`

const Notice = styled.div<{ $tone: 'info' | 'warning' }>`
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: ${({ theme }) => theme.space.xs};
  padding: ${({ theme }) => `${theme.space.sm} ${theme.space.md}`};
  border-inline-start: 3px solid
    ${({ $tone, theme }) => ($tone === 'warning' ? theme.colors.danger : theme.colors.border)};
  border-radius: ${({ theme }) => theme.radii.sm};
  background: ${({ theme }) => theme.colors.background};
  font-size: ${({ theme }) => theme.fontSizes.sm};
`

function QuoteLine({ item }: { item: QuoteItem }) {
  const { t } = useTranslation('checkout')
  const { t: tCommon } = useTranslation('common')
  const { formatMoney, formatNumber } = useLocaleFormat()
  const name = item.productName ?? t('summary.unavailableName')
  const details = [
    item.size && `${t('summary.size')} ${item.size}`,
    item.color && `${t('summary.color')} ${item.color.name}`,
    `${t('summary.quantity')} ${formatNumber(item.quantity)}`,
  ].filter(Boolean)

  return (
    <Line>
      <ImageWithFallback
        src={item.image?.url}
        alt={item.image?.alt?.trim() || name}
        fallbackLabel={tCommon('image.unavailableFor', { name })}
      />
      <LineBody>
        <LineName>
          <bdi>{name}</bdi>
        </LineName>
        <Muted dir="auto">{details.join(' · ')}</Muted>
        {item.status === 'UNAVAILABLE' && <Warning>{t('summary.itemUnavailable')}</Warning>}
        {item.status === 'INSUFFICIENT_STOCK' && <Warning>{t('summary.itemInsufficientStock')}</Warning>}
        {item.priceChanged && <Muted>{t('summary.itemPriceChanged')}</Muted>}
      </LineBody>
      <Amount>{formatMoney(item.lineTotal)}</Amount>
    </Line>
  )
}

type CheckoutSummaryProps = {
  /** The quote for the chosen fulfillment method; undefined while none is chosen or it loads. */
  quote: CheckoutQuoteResponse | undefined
  /** Shown instead of the totals (choose a method, loading, error). */
  placeholder?: ReactNode
  /** The pay action. */
  children: ReactNode
}

/** The backend's quote: lines, subtotal, delivery fee and total, with what blocks paying. */
export function CheckoutSummary({ quote, placeholder, children }: CheckoutSummaryProps) {
  const titleId = useId()
  const { t } = useTranslation('checkout')
  const { formatMoney } = useLocaleFormat()
  const priceChanged = quote?.items.some((item) => item.priceChanged) ?? false

  return (
    <Section aria-labelledby={titleId}>
      <Title id={titleId}>{t('summary.title')}</Title>
      {quote && !placeholder ? (
        <>
          <Lines aria-label={t('summary.items')}>
            {quote.items.map((item) => (
              <QuoteLine key={item.variantId} item={item} />
            ))}
          </Lines>
          <Totals aria-live="polite">
            <div>
              <dt>{t('summary.subtotal')}</dt>
              <dd>{formatMoney(quote.subtotal)}</dd>
            </div>
            <div>
              <dt>{t('summary.deliveryFee')}</dt>
              <dd>{formatMoney(quote.deliveryFee)}</dd>
            </div>
            <Total>
              <dt>{t('summary.total')}</dt>
              <dd>{formatMoney(quote.total)}</dd>
            </Total>
          </Totals>
          {priceChanged && <Notice $tone="info">{t('summary.priceChanged')}</Notice>}
          {!quote.canPay && (
            <Notice $tone="warning" role="alert">
              <p>{t('summary.blocked')}</p>
              <Link to="/cart">{t('summary.reviewCart')}</Link>
            </Notice>
          )}
        </>
      ) : (
        placeholder
      )}
      {children}
    </Section>
  )
}
