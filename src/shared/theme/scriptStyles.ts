import { css, type DefaultTheme } from 'styled-components'

type ThemeValue = (theme: DefaultTheme) => string

/**
 * Tracked uppercase is a Latin-only detail (tokens.md §2.5): under Hebrew and Arabic there is no case transform,
 * tracking is 0 (it breaks Arabic joining) and, where the spec says so, the label is set one size step larger.
 */
export const latinCaps = (tracking: ThemeValue, rtlFontSize?: ThemeValue) => css`
  text-transform: uppercase;
  letter-spacing: ${({ theme }) => tracking(theme)};

  &:is(:lang(he), :lang(ar)) {
    text-transform: none;
    letter-spacing: ${({ theme }) => theme.letterSpacing.none};
    ${({ theme }) => (rtlFontSize ? `font-size: ${rtlFontSize(theme)};` : '')}
  }
`

/**
 * Serif display text: Latin tracking, none in Hebrew; Arabic (Markazi Text) gets the taller line height and is
 * scaled by `typography.arabicDisplayScale`.
 */
export const serifDisplay = (fontSize: ThemeValue, lineHeight: (theme: DefaultTheme) => number) => css`
  font-family: ${({ theme }) => theme.fonts.display};
  font-size: ${({ theme }) => fontSize(theme)};
  line-height: ${({ theme }) => lineHeight(theme)};

  &:lang(he) {
    letter-spacing: ${({ theme }) => theme.letterSpacing.none};
  }

  &:lang(ar) {
    letter-spacing: ${({ theme }) => theme.letterSpacing.none};
    line-height: ${({ theme }) => theme.lineHeights.displayArabic};
    font-size: ${({ theme }) => `calc(${fontSize(theme)} * ${theme.typography.arabicDisplayScale})`};
  }
`

/** Colour/underline/border transitions (reduced motion is handled globally). */
export const fastTransition = (...properties: string[]) => css`
  transition-property: ${properties.join(', ')};
  transition-duration: ${({ theme }) => theme.motion.duration.fast};
  transition-timing-function: ${({ theme }) => theme.motion.easing.editorial};
`

/**
 * Focus ring for items inside a horizontal scroller: `overflow` clips an outside ring, so it is drawn inset and
 * without the halo (tokens.md §8).
 */
export const insetFocusRing = css`
  &:focus-visible {
    outline-offset: ${({ theme }) => theme.focusRing.insetOffset};
    box-shadow: none;
  }
`
