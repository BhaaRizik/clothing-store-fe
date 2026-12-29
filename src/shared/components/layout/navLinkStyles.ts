import styled, { css } from 'styled-components'
import { fastTransition, insetFocusRing, latinCaps } from '@/shared/theme/scriptStyles'
import { media } from '@/shared/theme/theme'
import { visuallyHiddenStyles, visuallyShownStyles } from '../ui/visuallyHiddenStyles'

/**
 * Link styles of the storefront shell (docs/design/components.md §1–2). They live in shared code because the shell's
 * links are rendered by several features (categories, auth, cart) next to the layout's own links.
 */

/** Department link in the header (`CategoryNavLinks variant="header"`). Inside the mobile scroller below 1024. */
export const departmentLinkStyles = css`
  display: inline-flex;
  align-items: center;
  justify-content: center;
  min-height: ${({ theme }) => theme.layout.touchTarget};
  max-inline-size: ${({ theme }) => theme.sizes.navItemMaxInline};
  font-size: ${({ theme }) => theme.fontSizes.xs};
  font-weight: ${({ theme }) => theme.fontWeights.medium};
  line-height: ${({ theme }) => theme.lineHeights.tight};
  color: ${({ theme }) => theme.colors.text};
  text-align: center;
  text-decoration: none;
  text-decoration-thickness: ${({ theme }) => theme.textDecoration.thickness};
  text-underline-offset: ${({ theme }) => theme.textDecoration.offsetNav};
  text-wrap: balance;
  white-space: normal;
  ${latinCaps(
    (theme) => theme.letterSpacing.nav,
    (theme) => theme.fontSizes.sm,
  )}
  ${fastTransition('color', 'text-decoration-color')}
  ${insetFocusRing}

  &:hover,
  &[aria-current='page'] {
    text-decoration-line: underline;
  }

  &:active {
    color: ${({ theme }) => theme.colors.primaryHover};
  }

  ${media.lg} {
    max-inline-size: ${({ theme }) => theme.sizes.navItemMaxInlineLg};

    &:focus-visible {
      outline-offset: ${({ theme }) => theme.focusRing.offset};
      box-shadow: 0 0 0 ${({ theme }) => theme.focusRing.halo} var(--focus-halo);
    }
  }
`

/** Link in a footer column, on the ink surface. */
export const footerLinkStyles = css`
  display: inline-flex;
  align-items: center;
  min-height: ${({ theme }) => theme.layout.touchTarget};
  font-size: ${({ theme }) => theme.fontSizes.sm};
  color: ${({ theme }) => theme.colors.onInverseMuted};
  text-decoration: none;
  overflow-wrap: anywhere;
  ${fastTransition('color', 'text-decoration-color')}

  &:hover,
  &:focus-visible,
  &:active {
    color: ${({ theme }) => theme.colors.onInverse};
  }

  &:hover,
  &:focus-visible {
    text-decoration-line: underline;
  }
`

/**
 * Account and cart items in the header: 44 × 44 icon-only below 768 (the text stays as the accessible name), icon +
 * text from 768. Current page = a 2px bar at the block-end (shape, not colour).
 */
export const headerUtilityStyles = css`
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: ${({ theme }) => theme.space.xs};
  min-width: ${({ theme }) => theme.layout.touchTarget};
  min-height: ${({ theme }) => theme.layout.touchTarget};
  padding: 0;
  border: 0;
  border-radius: ${({ theme }) => theme.radii.none};
  background: none;
  color: ${({ theme }) => theme.colors.text};
  font-family: inherit;
  font-size: ${({ theme }) => theme.fontSizes.sm};
  font-weight: ${({ theme }) => theme.fontWeights.medium};
  line-height: ${({ theme }) => theme.lineHeights.tight};
  text-decoration: none;
  cursor: pointer;
  ${fastTransition('color', 'text-decoration-color')}

  &:hover {
    color: ${({ theme }) => theme.colors.primaryHover};
  }

  &[aria-current='page'] {
    box-shadow: inset 0 ${({ theme }) => `-${theme.borders.strong}`} 0 currentColor;
  }

  &[aria-current='page']:focus-visible {
    box-shadow:
      inset 0 ${({ theme }) => `-${theme.borders.strong}`} 0 currentColor,
      0 0 0 ${({ theme }) => theme.focusRing.halo} var(--focus-halo);
  }

  ${media.md} {
    &:hover {
      color: ${({ theme }) => theme.colors.text};
      text-decoration-line: underline;
    }
  }
`

/** Text of a header utility: visually hidden (still the accessible name) below 768, visible from 768. */
export const HeaderUtilityLabel = styled.span`
  ${visuallyHiddenStyles}

  ${media.md} {
    ${visuallyShownStyles}
  }
`
