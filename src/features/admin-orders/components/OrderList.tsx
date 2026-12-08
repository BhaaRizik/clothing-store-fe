import { useTranslation } from 'react-i18next'
import styled from 'styled-components'
import { Price } from '@/shared/components/Price'
import { VisuallyHidden } from '@/shared/components/ui/VisuallyHidden'
import { useLocaleFormat } from '@/shared/i18n/useLocaleFormat'
import { breakpoints } from '@/shared/theme/theme'
import { useDateTimeFormat } from '../hooks/useDateTimeFormat'
import { useMediaQuery } from '../hooks/useMediaQuery'
import { useOrderLabels } from '../hooks/useOrderLabels'
import type { AdminOrderSummary } from '../types/adminOrder'
import { adminOrderPath, type OrderListLinkState } from '../utils/orderListSearch'
import { FulfillmentStatusBadge, PaymentStatusBadge } from './StatusBadge'
import { Rows, TextLink } from './styles'

const WIDE_SCREEN = `(min-width: ${breakpoints.md}px)`

const TableScroller = styled.div`
  overflow-x: auto;
  border: 1px solid ${({ theme }) => theme.colors.border};
  border-radius: ${({ theme }) => theme.radii.lg};
`

const Table = styled.table`
  width: 100%;
  border-collapse: collapse;
  font-size: ${({ theme }) => theme.fontSizes.sm};

  th,
  td {
    padding: ${({ theme }) => `${theme.space.sm} ${theme.space.md}`};
    text-align: start;
    vertical-align: middle;
    border-bottom: 1px solid ${({ theme }) => theme.colors.border};
  }

  thead th {
    background: ${({ theme }) => theme.colors.surface};
    font-weight: ${({ theme }) => theme.fontWeights.bold};
    white-space: nowrap;
  }

  tbody tr:last-child > * {
    border-bottom: 0;
  }

  tbody th {
    font-weight: ${({ theme }) => theme.fontWeights.regular};
    white-space: nowrap;
  }

  .numeric {
    text-align: end;
    white-space: nowrap;
  }

  /* Price renders a paragraph; keep it inline with the row. */
  .numeric p {
    display: inline;
    font-size: inherit;
  }
`

const Cards = styled.ul`
  list-style: none;
  margin: 0;
  padding: 0;
  display: flex;
  flex-direction: column;
  gap: ${({ theme }) => theme.space.md};
`

const Card = styled.li`
  display: flex;
  flex-direction: column;
  gap: ${({ theme }) => theme.space.sm};
  padding: ${({ theme }) => theme.space.md};
  border: 1px solid ${({ theme }) => theme.colors.border};
  border-radius: ${({ theme }) => theme.radii.lg};
`

const CardTitle = styled.h3`
  font-size: ${({ theme }) => theme.fontSizes.md};
`

const Badges = styled.div`
  display: flex;
  flex-wrap: wrap;
  gap: ${({ theme }) => theme.space.xs};
`

type OrderListProps = {
  orders: AdminOrderSummary[]
  caption: string
  /** The list's `?query`, handed to each order link so the order page can link back to this view. */
  listSearch: string
}

function OrderLink({ orderNumber, listSearch }: { orderNumber: string; listSearch: string }) {
  return (
    <TextLink to={adminOrderPath(orderNumber)} state={{ listSearch } satisfies OrderListLinkState}>
      <bdi dir="ltr">{orderNumber}</bdi>
    </TextLink>
  )
}

/** Orders as a table on wide screens and as stacked cards on narrow ones (only one is rendered). */
export function OrderList({ orders, caption, listSearch }: OrderListProps) {
  const { t } = useTranslation('adminOrders')
  const labels = useOrderLabels()
  const formatDateTime = useDateTimeFormat()
  const { formatNumber } = useLocaleFormat()
  const wide = useMediaQuery(WIDE_SCREEN, true)

  if (!wide) {
    return (
      <Cards aria-label={caption}>
        {orders.map((order) => (
          <Card key={order.orderNumber}>
            <CardTitle>
              <OrderLink orderNumber={order.orderNumber} listSearch={listSearch} />
            </CardTitle>
            <Badges>
              <FulfillmentStatusBadge status={order.fulfillmentStatus} />
              <PaymentStatusBadge status={order.paymentStatus} />
            </Badges>
            <Rows>
              <div>
                <dt>{t('list.columns.date')}</dt>
                <dd>{formatDateTime(order.createdAt) ?? order.createdAt}</dd>
              </div>
              <div>
                <dt>{t('list.columns.customer')}</dt>
                <dd>
                  <bdi>{order.contactName}</bdi>
                </dd>
              </div>
              <div>
                <dt>{t('list.columns.method')}</dt>
                <dd>{labels.method(order.fulfillmentMethod)}</dd>
              </div>
              <div>
                <dt>{t('list.columns.items')}</dt>
                <dd>{formatNumber(order.itemCount)}</dd>
              </div>
              <div>
                <dt>{t('list.columns.total')}</dt>
                <dd>
                  <Price price={order.total} />
                </dd>
              </div>
            </Rows>
          </Card>
        ))}
      </Cards>
    )
  }

  return (
    <TableScroller>
      <Table>
        <caption>
          <VisuallyHidden>{caption}</VisuallyHidden>
        </caption>
        <thead>
          <tr>
            <th scope="col">{t('list.columns.orderNumber')}</th>
            <th scope="col">{t('list.columns.date')}</th>
            <th scope="col">{t('list.columns.customer')}</th>
            <th scope="col">{t('list.columns.method')}</th>
            <th scope="col" className="numeric">
              {t('list.columns.items')}
            </th>
            <th scope="col" className="numeric">
              {t('list.columns.total')}
            </th>
            <th scope="col">{t('list.columns.payment')}</th>
            <th scope="col">{t('list.columns.status')}</th>
          </tr>
        </thead>
        <tbody>
          {orders.map((order) => (
            <tr key={order.orderNumber}>
              <th scope="row">
                <OrderLink orderNumber={order.orderNumber} listSearch={listSearch} />
              </th>
              <td>{formatDateTime(order.createdAt) ?? order.createdAt}</td>
              <td>
                <bdi>{order.contactName}</bdi>
              </td>
              <td>{labels.method(order.fulfillmentMethod)}</td>
              <td className="numeric">{formatNumber(order.itemCount)}</td>
              <td className="numeric">
                <Price price={order.total} />
              </td>
              <td>
                <PaymentStatusBadge status={order.paymentStatus} />
              </td>
              <td>
                <FulfillmentStatusBadge status={order.fulfillmentStatus} />
              </td>
            </tr>
          ))}
        </tbody>
      </Table>
    </TableScroller>
  )
}
