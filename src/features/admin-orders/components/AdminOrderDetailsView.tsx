import { useId, type ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import styled from 'styled-components'
import { ImageWithFallback } from '@/shared/components/ImageWithFallback'
import { PageTitle } from '@/shared/components/ui/PageTitle'
import { useLocaleFormat } from '@/shared/i18n/useLocaleFormat'
import { media } from '@/shared/theme/theme'
import { useDateTimeFormat } from '../hooks/useDateTimeFormat'
import { useOrderLabels } from '../hooks/useOrderLabels'
import type { AdminOrderDetails, AdminOrderItem } from '../types/adminOrder'
import { FulfillmentStatusUpdate } from './FulfillmentStatusUpdate'
import { FulfillmentStatusBadge, PaymentStatusBadge } from './StatusBadge'
import { Panel, PanelTitle, Rows } from './styles'

const Header = styled.header`
  display: flex;
  flex-direction: column;
  gap: ${({ theme }) => theme.space.sm};
  margin-bottom: ${({ theme }) => theme.space.xl};
`

const Badges = styled.div`
  display: flex;
  flex-wrap: wrap;
  gap: ${({ theme }) => theme.space.xs};
`

const Dates = styled(Rows)`
  max-width: 28rem;
`

const Layout = styled.div`
  display: grid;
  gap: ${({ theme }) => theme.space.xl};

  ${media.lg} {
    grid-template-columns: minmax(0, 3fr) minmax(0, 2fr);
    align-items: start;
  }
`

const Column = styled.div`
  display: flex;
  flex-direction: column;
  gap: ${({ theme }) => theme.space.lg};
  min-width: 0;
`

const Lines = styled.ul`
  list-style: none;
  margin: 0;
  padding: 0;
  display: flex;
  flex-direction: column;
  gap: ${({ theme }) => theme.space.lg};
`

const Line = styled.li`
  display: grid;
  grid-template-columns: 4.5rem minmax(0, 1fr);
  gap: ${({ theme }) => theme.space.md};
  align-items: start;
`

const LineBody = styled.div`
  display: flex;
  flex-direction: column;
  gap: ${({ theme }) => theme.space.xs};
  min-width: 0;
`

const LineName = styled.h3`
  font-size: ${({ theme }) => theme.fontSizes.md};
  overflow-wrap: anywhere;
`

const LineRows = styled(Rows)`
  font-size: ${({ theme }) => theme.fontSizes.sm};
`

const Total = styled.div`
  padding-top: ${({ theme }) => theme.space.xs};
  border-top: 1px solid ${({ theme }) => theme.colors.border};
  font-size: ${({ theme }) => theme.fontSizes.lg};
  font-weight: ${({ theme }) => theme.fontWeights.bold};

  dt {
    color: inherit;
  }
`

const Text = styled.p`
  white-space: pre-line;
  overflow-wrap: anywhere;
`

function Item({ item }: { item: AdminOrderItem }) {
  const { t } = useTranslation('adminOrders')
  const { t: tCommon } = useTranslation('common')
  const { formatMoney, formatNumber } = useLocaleFormat()
  const name = item.productName ?? t('details.unavailableName')
  const notAvailable = t('details.notAvailable')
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
        <LineRows>
          <div>
            <dt>{t('details.sku')}</dt>
            <dd>
              <bdi dir="ltr">{item.sku ?? notAvailable}</bdi>
            </dd>
          </div>
          <div>
            <dt>{t('details.size')}</dt>
            <dd>
              <bdi>{item.size ?? notAvailable}</bdi>
            </dd>
          </div>
          <div>
            <dt>{t('details.color')}</dt>
            <dd>
              <bdi>{item.color?.name ?? notAvailable}</bdi>
            </dd>
          </div>
          <div>
            <dt>{t('details.quantity')}</dt>
            <dd>{formatNumber(item.quantity)}</dd>
          </div>
          <div>
            <dt>{t('details.unitPrice')}</dt>
            <dd>{formatMoney(item.unitPrice)}</dd>
          </div>
          <div>
            <dt>{t('details.lineTotal')}</dt>
            <dd>
              <strong>{formatMoney(item.lineTotal)}</strong>
            </dd>
          </div>
        </LineRows>
      </LineBody>
    </Line>
  )
}

function Section({ title, children }: { title: string; children: ReactNode }) {
  const titleId = useId()
  return (
    <Panel aria-labelledby={titleId}>
      <PanelTitle id={titleId}>{title}</PanelTitle>
      {children}
    </Panel>
  )
}

function FulfillmentSection({ fulfillment }: { fulfillment: AdminOrderDetails['fulfillment'] }) {
  const { t } = useTranslation('adminOrders')
  const labels = useOrderLabels()
  const { address, pickupInstructions } = fulfillment
  return (
    <Section title={t('details.fulfillment')}>
      <Rows>
        <div>
          <dt>{t('details.method')}</dt>
          <dd>{labels.method(fulfillment.method)}</dd>
        </div>
      </Rows>
      {fulfillment.method === 'DELIVERY' ? (
        <div>
          <strong>{t('details.address')}</strong>
          {address ? (
            <Text dir="auto">
              {`${address.street} ${address.houseNumber}`}
              {address.apartment ? `, ${t('details.apartment', { apartment: address.apartment })}` : ''}
              {`\n${address.city}${address.postalCode ? ` ${address.postalCode}` : ''}`}
              {address.notes ? `\n${t('details.notes')}: ${address.notes}` : ''}
            </Text>
          ) : (
            <Text>{t('details.noAddress')}</Text>
          )}
        </div>
      ) : (
        pickupInstructions && (
          <div>
            <strong>{t('details.pickupInstructions')}</strong>
            <Text dir="auto">{pickupInstructions}</Text>
          </div>
        )
      )}
    </Section>
  )
}

/** Everything about one order for store staff, with the fulfillment status control. */
export function AdminOrderDetailsView({ order }: { order: AdminOrderDetails }) {
  const { t } = useTranslation('adminOrders')
  const { formatMoney } = useLocaleFormat()
  const formatDateTime = useDateTimeFormat()

  return (
    <>
      <Header>
        {/* An order number (Latin letters and digits) keeps its order inside Hebrew and Arabic text. */}
        <PageTitle>{t('details.title', { orderNumber: order.orderNumber })}</PageTitle>
        <Badges>
          <FulfillmentStatusBadge status={order.fulfillmentStatus} />
          <PaymentStatusBadge status={order.paymentStatus} />
        </Badges>
        <Dates>
          <div>
            <dt>{t('details.createdAt')}</dt>
            <dd>{formatDateTime(order.createdAt) ?? order.createdAt}</dd>
          </div>
          <div>
            <dt>{t('details.updatedAt')}</dt>
            <dd>{formatDateTime(order.updatedAt) ?? order.updatedAt}</dd>
          </div>
        </Dates>
      </Header>
      <Layout>
        <Column>
          <Section title={t('details.items')}>
            <Lines>
              {order.items.map((item) => (
                <Item key={item.variantId} item={item} />
              ))}
            </Lines>
          </Section>
          <Section title={t('details.totals')}>
            <Rows>
              <div>
                <dt>{t('details.subtotal')}</dt>
                <dd>{formatMoney(order.subtotal)}</dd>
              </div>
              <div>
                <dt>{t('details.discount')}</dt>
                <dd>{formatMoney(order.discountTotal)}</dd>
              </div>
              <div>
                <dt>{t('details.deliveryFee')}</dt>
                <dd>{formatMoney(order.deliveryFee)}</dd>
              </div>
              <Total>
                <dt>{t('details.total')}</dt>
                <dd>{formatMoney(order.total)}</dd>
              </Total>
            </Rows>
          </Section>
        </Column>
        <Column>
          <FulfillmentStatusUpdate order={order} />
          <Section title={t('details.contact')}>
            <Rows>
              <div>
                <dt>{t('details.name')}</dt>
                <dd>
                  <bdi>{order.contact.fullName}</bdi>
                </dd>
              </div>
              <div>
                <dt>{t('details.email')}</dt>
                <dd>
                  <bdi dir="ltr">{order.contact.email}</bdi>
                </dd>
              </div>
              <div>
                <dt>{t('details.phone')}</dt>
                <dd>
                  <bdi dir="ltr">{order.contact.phone}</bdi>
                </dd>
              </div>
            </Rows>
          </Section>
          <FulfillmentSection fulfillment={order.fulfillment} />
          <Section title={t('details.payment')}>
            <Rows>
              <div>
                <dt>{t('details.paymentStatus')}</dt>
                <dd>
                  <PaymentStatusBadge status={order.paymentStatus} />
                </dd>
              </div>
              <div>
                <dt>{t('details.provider')}</dt>
                <dd>
                  <bdi>{order.payment.provider}</bdi>
                </dd>
              </div>
              <div>
                <dt>{t('details.providerPaymentId')}</dt>
                <dd>
                  <bdi dir="ltr">{order.payment.providerPaymentId ?? t('details.notAvailable')}</bdi>
                </dd>
              </div>
            </Rows>
          </Section>
        </Column>
      </Layout>
    </>
  )
}
