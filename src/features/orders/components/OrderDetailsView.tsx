import { useId, type ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import styled from 'styled-components'
import { ImageWithFallback } from '@/shared/components/ImageWithFallback'
import { PageTitle } from '@/shared/components/ui/PageTitle'
import { intlLocaleOf } from '@/shared/i18n/language'
import { useLanguage } from '@/shared/i18n/useLanguage'
import { useLocaleFormat } from '@/shared/i18n/useLocaleFormat'
import { media } from '@/shared/theme/theme'
import type { OrderFulfillment, OrderItem, OrderResponse } from '../types/order'

const Header = styled.div`
  display: flex;
  flex-direction: column;
  gap: ${({ theme }) => theme.space.sm};
  margin-bottom: ${({ theme }) => theme.space.xl};

  h1:focus {
    outline: none;
  }
`

const OrderNumber = styled.p`
  font-size: ${({ theme }) => theme.fontSizes.lg};

  strong {
    font-size: ${({ theme }) => theme.fontSizes.xl};
    letter-spacing: 0.02em;
  }
`

const Layout = styled.div`
  display: grid;
  gap: ${({ theme }) => theme.space.xl};

  ${media.lg} {
    grid-template-columns: minmax(0, 3fr) minmax(0, 2fr);
    align-items: start;
  }
`

const Panel = styled.section`
  display: flex;
  flex-direction: column;
  gap: ${({ theme }) => theme.space.md};
  padding: ${({ theme }) => theme.space.lg};
  border-radius: ${({ theme }) => theme.radii.lg};
  background: ${({ theme }) => theme.colors.surface};
`

const PanelTitle = styled.h2`
  font-size: ${({ theme }) => theme.fontSizes.lg};
`

const Lines = styled.ul`
  list-style: none;
  margin: 0;
  padding: 0;
  display: flex;
  flex-direction: column;
  gap: ${({ theme }) => theme.space.md};
`

const Line = styled.li`
  display: grid;
  grid-template-columns: 4rem minmax(0, 1fr) auto;
  gap: ${({ theme }) => theme.space.sm};
  align-items: start;
`

const LineName = styled.h3`
  font-size: ${({ theme }) => theme.fontSizes.md};
  overflow-wrap: anywhere;
`

const Muted = styled.p`
  font-size: ${({ theme }) => theme.fontSizes.sm};
  color: ${({ theme }) => theme.colors.textMuted};
`

const Amount = styled.p`
  font-weight: ${({ theme }) => theme.fontWeights.bold};
  white-space: nowrap;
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
    text-align: end;
    overflow-wrap: anywhere;
  }
`

const Total = styled.div`
  padding-top: ${({ theme }) => theme.space.xs};
  border-top: 1px solid ${({ theme }) => theme.colors.border};
  font-size: ${({ theme }) => theme.fontSizes.lg};
  font-weight: ${({ theme }) => theme.fontWeights.bold};
`

const Side = styled.div`
  display: flex;
  flex-direction: column;
  gap: ${({ theme }) => theme.space.lg};
`

const Text = styled.p`
  white-space: pre-line;
  overflow-wrap: anywhere;
`

function Item({ item }: { item: OrderItem }) {
  const { t } = useTranslation('orders')
  const { t: tCommon } = useTranslation('common')
  const { formatMoney, formatNumber } = useLocaleFormat()
  const name = item.productName ?? t('confirmation.unavailableName')
  const details = [
    item.size && `${t('confirmation.size')} ${item.size}`,
    item.color && `${t('confirmation.color')} ${item.color.name}`,
    `${t('confirmation.quantity')} ${formatNumber(item.quantity)}`,
  ].filter(Boolean)
  return (
    <Line>
      <ImageWithFallback src={item.image?.url} alt={item.image?.alt?.trim() || name} fallbackLabel={tCommon('image.unavailableFor', { name })} />
      <div>
        <LineName>
          <bdi>{name}</bdi>
        </LineName>
        <Muted dir="auto">{details.join(' · ')}</Muted>
      </div>
      <Amount>{formatMoney(item.lineTotal)}</Amount>
    </Line>
  )
}

function FulfillmentDetails({ fulfillment }: { fulfillment: OrderFulfillment }) {
  const { t } = useTranslation('orders')
  const { address, pickupInstructions } = fulfillment
  if (fulfillment.method === 'PICKUP') {
    return (
      <>
        <Text>
          <strong>{t('confirmation.pickup')}</strong>
        </Text>
        {pickupInstructions && <Text dir="auto">{pickupInstructions}</Text>}
      </>
    )
  }
  return (
    <>
      <Text>
        <strong>{t('confirmation.delivery')}</strong>
      </Text>
      {address && (
        <Text dir="auto">
          {`${address.street} ${address.houseNumber}`}
          {address.apartment ? `, ${t('confirmation.apartment', { apartment: address.apartment })}` : ''}
          {`\n${address.city}${address.postalCode ? ` ${address.postalCode}` : ''}`}
          {address.notes ? `\n${t('confirmation.notes')} ${address.notes}` : ''}
        </Text>
      )}
    </>
  )
}

type OrderDetailsViewProps = {
  order: OrderResponse
  /** The page heading (the only h1 of the page). */
  title: string
  /** Next step(s) shown under the fulfillment panel, e.g. "Continue shopping" or "Back to my orders". */
  actions?: ReactNode
}

/**
 * An order as the customer sees it: number, date, contact, items with totals and how it is received. Shared by the
 * guest order confirmation and the signed-in customer's order page.
 */
export function OrderDetailsView({ order, title, actions }: OrderDetailsViewProps) {
  const { t } = useTranslation('orders')
  const { language } = useLanguage()
  const { formatMoney } = useLocaleFormat()
  const itemsTitleId = useId()
  const fulfillmentTitleId = useId()
  const placedOn = Number.isNaN(Date.parse(order.createdAt))
    ? null
    : new Intl.DateTimeFormat(intlLocaleOf(language), { dateStyle: 'long', timeStyle: 'short' }).format(new Date(order.createdAt))

  return (
    <>
      <Header>
        <PageTitle>{title}</PageTitle>
        <OrderNumber>
          {t('confirmation.orderNumber')}: <strong dir="ltr">{order.orderNumber}</strong>
        </OrderNumber>
        <Rows>
          {placedOn && (
            <div>
              <dt>{t('confirmation.placedOn')}</dt>
              <dd>{placedOn}</dd>
            </div>
          )}
          <div>
            <dt>{t('confirmation.contactName')}</dt>
            <dd dir="auto">{order.contactName}</dd>
          </div>
          <div>
            <dt>{t('confirmation.paid')}</dt>
            <dd>{formatMoney(order.total)}</dd>
          </div>
        </Rows>
      </Header>
      <Layout>
        <Panel aria-labelledby={itemsTitleId}>
          <PanelTitle id={itemsTitleId}>{t('confirmation.items')}</PanelTitle>
          <Lines>
            {order.items.map((item) => (
              <Item key={item.variantId} item={item} />
            ))}
          </Lines>
          <Rows>
            <div>
              <dt>{t('confirmation.subtotal')}</dt>
              <dd>{formatMoney(order.subtotal)}</dd>
            </div>
            <div>
              <dt>{t('confirmation.deliveryFee')}</dt>
              <dd>{formatMoney(order.deliveryFee)}</dd>
            </div>
            <Total>
              <dt>{t('confirmation.total')}</dt>
              <dd>{formatMoney(order.total)}</dd>
            </Total>
          </Rows>
        </Panel>
        <Side>
          <Panel aria-labelledby={fulfillmentTitleId}>
            <PanelTitle id={fulfillmentTitleId}>{t('confirmation.fulfillment')}</PanelTitle>
            <FulfillmentDetails fulfillment={order.fulfillment} />
          </Panel>
          {actions}
        </Side>
      </Layout>
    </>
  )
}
