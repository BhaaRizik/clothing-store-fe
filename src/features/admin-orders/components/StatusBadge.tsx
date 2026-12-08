import styled from 'styled-components'
import { useOrderLabels } from '../hooks/useOrderLabels'
import type { FulfillmentStatus } from '../types/adminOrder'

export const Badge = styled.span`
  display: inline-block;
  padding: ${({ theme }) => `${theme.space.xxs} ${theme.space.xs}`};
  border: 1px solid ${({ theme }) => theme.colors.border};
  border-radius: ${({ theme }) => theme.radii.pill};
  background: ${({ theme }) => theme.colors.surfaceMuted};
  color: ${({ theme }) => theme.colors.text};
  font-size: ${({ theme }) => theme.fontSizes.sm};
  font-weight: ${({ theme }) => theme.fontWeights.medium};
  line-height: ${({ theme }) => theme.lineHeights.tight};
  white-space: nowrap;
`

/** The fulfillment status as a labelled badge (the text carries the meaning, not the color). */
export function FulfillmentStatusBadge({ status }: { status: FulfillmentStatus }) {
  const labels = useOrderLabels()
  return <Badge>{labels.status(status)}</Badge>
}

export function PaymentStatusBadge({ status }: { status: string }) {
  const labels = useOrderLabels()
  return <Badge>{labels.payment(status)}</Badge>
}
