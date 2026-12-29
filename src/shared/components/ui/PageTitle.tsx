import styled, { css } from 'styled-components'
import { serifDisplay } from '@/shared/theme/scriptStyles'

type TitleSize = 'page' | 'compact'

/**
 * The page's `h1` in the display serif. `$size="compact"` is the smaller title for admin pages. No margins: pages own
 * their spacing. The display size is fluid (`clamp`), so there is no breakpoint switch.
 */
export const PageTitle = styled.h1<{ $size?: TitleSize }>`
  font-weight: ${({ theme }) => theme.fontWeights.display};
  letter-spacing: ${({ theme }) => theme.letterSpacing.display};
  color: ${({ theme }) => theme.colors.text};
  text-wrap: balance;
  overflow-wrap: anywhere;

  ${({ $size = 'page' }) =>
    $size === 'compact'
      ? css`
          font-weight: ${({ theme }) => theme.fontWeights.displayMedium};
          ${serifDisplay(
            (theme) => theme.fontSizes.xl,
            (theme) => theme.lineHeights.tight,
          )}
        `
      : serifDisplay(
          (theme) => theme.fontSizes.display,
          (theme) => theme.lineHeights.display,
        )}
`
