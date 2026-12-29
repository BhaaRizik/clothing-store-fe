import { useTranslation } from 'react-i18next'
import { Link } from 'react-router'
import styled, { css } from 'styled-components'
import { fastTransition } from '@/shared/theme/scriptStyles'
import { media } from '@/shared/theme/theme'

/**
 * Temporary typographic wordmark (decision D2): `brand.name` in the display serif, uppercase and tracked. The name is
 * Latin in every locale, so case and tracking stay on Hebrew and Arabic pages (scoped exception to the script rule).
 * If `brand.name` is ever localised to Hebrew or Arabic, drop case and tracking for that locale.
 */
const wordmarkStyles = css`
  font-family: ${({ theme }) => theme.fonts.display};
  font-weight: ${({ theme }) => theme.fontWeights.displayMedium};
  font-size: ${({ theme }) => theme.fontSizes.sm};
  line-height: ${({ theme }) => theme.lineHeights.tight};
  letter-spacing: ${({ theme }) => theme.letterSpacing.wordmarkCompact};
  text-transform: uppercase;
  text-decoration: none;
  white-space: normal;
  text-wrap: balance;
  overflow-wrap: anywhere;

  ${media.wordmarkRegular} {
    font-size: ${({ theme }) => theme.fontSizes.md};
    letter-spacing: ${({ theme }) => theme.letterSpacing.wordmark};
  }
`

const HeaderWordmark = styled(Link)`
  ${wordmarkStyles}
  display: inline-block;
  color: ${({ theme }) => theme.colors.text};
  text-underline-offset: ${({ theme }) => theme.textDecoration.offset};
  ${fastTransition('text-decoration-color')}

  &:hover {
    text-decoration-line: underline;
  }

  ${media.lg} {
    font-size: ${({ theme }) => theme.fontSizes.xl};
  }
`

const PlainWordmark = styled.span`
  ${wordmarkStyles}
`

type WordmarkProps = { className?: string }

/** The header wordmark: links home; its accessible name is the store name. */
export function WordmarkLink({ to, className }: WordmarkProps & { to: string }) {
  const { t } = useTranslation('common')
  return (
    <HeaderWordmark to={to} translate="no" className={className}>
      {t('brand.name')}
    </HeaderWordmark>
  )
}

/** The wordmark as text (footer bottom row, admin brand): not a link. */
export function Wordmark({ className }: WordmarkProps) {
  const { t } = useTranslation('common')
  return (
    <PlainWordmark translate="no" className={className}>
      {t('brand.name')}
    </PlainWordmark>
  )
}
