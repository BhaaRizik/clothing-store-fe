import { useTranslation } from 'react-i18next'
import { NavLink } from 'react-router'
import styled from 'styled-components'
import { useLocaleFormat } from '@/shared/i18n/useLocaleFormat'
import { useCart } from '../hooks/useCart'

const Link = styled(NavLink)`
  display: inline-flex;
  align-items: center;
  gap: ${({ theme }) => theme.space.xs};
  text-decoration: none;
  font-weight: ${({ theme }) => theme.fontWeights.medium};
  padding: ${({ theme }) => `${theme.space.xs} 0`};
  border-bottom: 2px solid transparent;

  &:hover,
  &[aria-current='page'] {
    border-bottom-color: currentColor;
  }
`

const Count = styled.span`
  min-width: 1.5rem;
  padding: 0 ${({ theme }) => theme.space.xxs};
  border-radius: ${({ theme }) => theme.radii.pill};
  background: ${({ theme }) => theme.colors.primary};
  color: ${({ theme }) => theme.colors.onPrimary};
  font-size: ${({ theme }) => theme.fontSizes.sm};
  line-height: 1.5rem;
  text-align: center;
`

/** Header link to the cart with the backend's item count (hidden when 0 or unknown). */
export function CartLink() {
  const { cart } = useCart()
  const { t } = useTranslation('cart')
  const { formatNumber } = useLocaleFormat()
  const count = cart?.itemCount ?? 0

  return (
    <Link to="/cart" aria-label={count > 0 ? t('link.labelWithCount', { count }) : t('link.label')}>
      {t('link.label')}
      {count > 0 && <Count aria-hidden="true">{formatNumber(count)}</Count>}
    </Link>
  )
}
