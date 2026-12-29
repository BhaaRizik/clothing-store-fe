import { css, type DefaultTheme } from 'styled-components'
import { iconDataUrl, type IconName } from './iconPaths'

/**
 * Draws a decorative icon as the element's `::before`, in `currentColor`, via an SVG mask. Used where feature code
 * renders the styled element directly (`FieldMessage`, `RefreshErrorNotice`), so every usage gets the icon without
 * markup changes. Pseudo-element content is not exposed to assistive technology (`content: ''`).
 */
export const iconBefore = (name: IconName, size: (theme: DefaultTheme) => string) => css`
  &::before {
    content: '';
    flex: none;
    inline-size: ${({ theme }) => size(theme)};
    block-size: ${({ theme }) => size(theme)};
    background-color: currentColor;
    -webkit-mask: ${({ theme }) => iconDataUrl(name, theme.sizes.iconStroke)} center / contain no-repeat;
    mask: ${({ theme }) => iconDataUrl(name, theme.sizes.iconStroke)} center / contain no-repeat;
  }
`
