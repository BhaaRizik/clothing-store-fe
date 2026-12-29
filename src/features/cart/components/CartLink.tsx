import { useTranslation } from 'react-i18next'
import { NavLink } from 'react-router'
import styled from 'styled-components'
import { BagIcon } from '@/shared/components/icons'
import { HeaderUtilityLabel, headerUtilityStyles } from '@/shared/components/layout/navLinkStyles'
import { useLocaleFormat } from '@/shared/i18n/useLocaleFormat'
import { useCart } from '../hooks/useCart'

const Link = styled(NavLink)`
  ${headerUtilityStyles}
`

const Count = styled.span`
  display: inline-grid;
  place-items: center;
  min-inline-size: ${({ theme }) => theme.sizes.badge};
  block-size: ${({ theme }) => theme.sizes.badge};
  padding-inline: ${({ theme }) => theme.sizes.badgePaddingInline};
  border-radius: ${({ theme }) => theme.radii.circle};
  background: ${({ theme }) => theme.colors.primary};
  color: ${({ theme }) => theme.colors.onPrimary};
  font-size: ${({ theme }) => theme.fontSizes.badge};
  font-weight: ${({ theme }) => theme.fontWeights.medium};
  font-variant-numeric: tabular-nums;
  line-height: ${({ theme }) => theme.lineHeights.none};
`

/** Header link to the cart with the backend's item count (hidden when 0 or unknown). */
export function CartLink() {
  const { cart } = useCart()
  const { t } = useTranslation('cart')
  const { formatNumber } = useLocaleFormat()
  const count = cart?.itemCount ?? 0

  return (
    <Link to="/cart" aria-label={count > 0 ? t('link.labelWithCount', { count }) : t('link.label')}>
      <BagIcon />
      <HeaderUtilityLabel>{t('link.label')}</HeaderUtilityLabel>
      {count > 0 && <Count aria-hidden="true">{formatNumber(count)}</Count>}
    </Link>
  )
}
