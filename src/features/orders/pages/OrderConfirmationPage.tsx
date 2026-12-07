import { useId, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useParams } from 'react-router'
import styled from 'styled-components'
import { isNotFoundError } from '@/shared/api/apiError'
import { ErrorState } from '@/shared/components/ErrorState'
import { ImageWithFallback } from '@/shared/components/ImageWithFallback'
import { LoadingState } from '@/shared/components/LoadingState'
import { StateMessage } from '@/shared/components/StateMessage'
import { ButtonLink } from '@/shared/components/ui/Button'
import { PageTitle } from '@/shared/components/ui/PageTitle'
import { useLanguage } from '@/shared/i18n/useLanguage'
import { useLocaleFormat } from '@/shared/i18n/useLocaleFormat'
import { intlLocaleOf } from '@/shared/i18n/language'
import { media } from '@/shared/theme/theme'
import { useOrder } from '../hooks/useOrder'
import type { OrderFulfillment, OrderItem, OrderResponse } from '../types/order'
import { orderTokenStore } from '../utils/orderTokenStorage'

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

function OrderDetails({ order }: { order: OrderResponse }) {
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
        <PageTitle>{t('confirmation.title')}</PageTitle>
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
          <ButtonLink to="/categories">{t('confirmation.continueShopping')}</ButtonLink>
        </Side>
      </Layout>
    </>
  )
}

/** The order confirmation, shown only for an order this tab placed (it holds the order's access token). */
export function OrderConfirmationPage() {
  const { orderNumber = '' } = useParams()
  const { t } = useTranslation('orders')
  const { t: tCommon } = useTranslation('common')
  const [accessToken] = useState(() => orderTokenStore.read(orderNumber))
  const order = useOrder(orderNumber, accessToken)

  const notFound = (
    <StateMessage
      titleAs="h1"
      title={t('confirmation.notFoundTitle')}
      description={t('confirmation.notFoundDescription')}
      actions={<ButtonLink to="/categories">{t('confirmation.continueShopping')}</ButtonLink>}
    />
  )

  const content = (() => {
    if (!accessToken) return notFound
    if (order.isPending) return <LoadingState label={t('confirmation.loading')} />
    if (order.isError) {
      if (isNotFoundError(order.error)) return notFound
      return <ErrorState titleAs="h1" title={t('confirmation.error')} error={order.error} onRetry={() => void order.refetch()} />
    }
    return <OrderDetails order={order.data} />
  })()

  return (
    <>
      <title>{tCommon('meta.pageTitle', { page: t('confirmation.pageTitle') })}</title>
      {content}
    </>
  )
}
