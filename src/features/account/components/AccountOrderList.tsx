import { useTranslation } from 'react-i18next'
import { Link } from 'react-router'
import styled from 'styled-components'
import { useLocaleFormat } from '@/shared/i18n/useLocaleFormat'
import { media } from '@/shared/theme/theme'
import { useDateFormat } from '../hooks/useDateFormat'
import { useOrderStatusLabels } from '../hooks/useOrderStatusLabels'
import type { AccountOrderSummary } from '../types/account'
import { accountOrderPath } from '../utils/accountPaths'

const List = styled.ul`
  list-style: none;
  margin: 0;
  padding: 0;
  display: grid;
  gap: ${({ theme }) => theme.space.md};

  ${media.md} {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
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

const OrderLink = styled(Link)`
  font-weight: ${({ theme }) => theme.fontWeights.bold};
  text-underline-offset: 0.2em;

  &:focus-visible {
    outline: 3px solid ${({ theme }) => theme.colors.focus};
    outline-offset: 2px;
  }
`

const Badges = styled.div`
  display: flex;
  flex-wrap: wrap;
  gap: ${({ theme }) => theme.space.xs};
`

const Badge = styled.span`
  display: inline-block;
  padding: ${({ theme }) => `${theme.space.xxs} ${theme.space.xs}`};
  border: 1px solid ${({ theme }) => theme.colors.border};
  border-radius: ${({ theme }) => theme.radii.pill};
  background: ${({ theme }) => theme.colors.surfaceMuted};
  font-size: ${({ theme }) => theme.fontSizes.sm};
  font-weight: ${({ theme }) => theme.fontWeights.medium};
  line-height: ${({ theme }) => theme.lineHeights.tight};
`

const Rows = styled.dl`
  display: flex;
  flex-direction: column;
  gap: ${({ theme }) => theme.space.xs};
  margin: 0;

  & > div {
    display: flex;
    flex-wrap: wrap;
    justify-content: space-between;
    gap: ${({ theme }) => `${theme.space.xxs} ${theme.space.md}`};
  }

  dt {
    color: ${({ theme }) => theme.colors.textMuted};
  }

  dd {
    margin: 0;
    text-align: end;
  }
`

type AccountOrderListProps = {
  orders: AccountOrderSummary[]
  label: string
}

/** The customer's orders as cards (one column on narrow screens, two on wide ones); each links to its details. */
export function AccountOrderList({ orders, label }: AccountOrderListProps) {
  const { t } = useTranslation('account')
  const { formatMoney, formatNumber } = useLocaleFormat()
  const formatDate = useDateFormat()
  const labels = useOrderStatusLabels()

  return (
    <List aria-label={label}>
      {orders.map((order) => (
        <Card key={order.orderNumber}>
          <CardTitle>
            <OrderLink to={accountOrderPath(order.orderNumber)} aria-label={t('list.orderLink', { orderNumber: order.orderNumber })}>
              <bdi dir="ltr">{order.orderNumber}</bdi>
            </OrderLink>
          </CardTitle>
          <Badges>
            <Badge>
              {t('list.payment')}: {labels.payment(order.paymentStatus)}
            </Badge>
            <Badge>
              {t('list.fulfillment')}: {labels.fulfillment(order.fulfillmentStatus)}
            </Badge>
          </Badges>
          <Rows>
            <div>
              <dt>{t('list.date')}</dt>
              <dd>{formatDate(order.createdAt) ?? order.createdAt}</dd>
            </div>
            <div>
              <dt>{t('list.items')}</dt>
              <dd>{formatNumber(order.itemCount)}</dd>
            </div>
            <div>
              <dt>{t('list.total')}</dt>
              <dd>{formatMoney(order.total)}</dd>
            </div>
          </Rows>
        </Card>
      ))}
    </List>
  )
}
