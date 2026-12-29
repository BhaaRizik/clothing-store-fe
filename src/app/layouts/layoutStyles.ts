import styled, { css } from 'styled-components'
import { media } from '@/shared/theme/theme'

/** Shell container: max width and the responsive gutters (tokens.md §7.2). */
export const Container = styled.div`
  width: 100%;
  max-width: ${({ theme }) => theme.layout.maxWidth};
  margin-inline: auto;
  padding-inline: ${({ theme }) => theme.layout.gutter.base};

  ${media.md} {
    padding-inline: ${({ theme }) => theme.layout.gutter.md};
  }

  ${media.xl} {
    padding-inline: ${({ theme }) => theme.layout.gutter.xl};
  }
`

/**
 * Single-row horizontal scroller (department nav and admin nav below 1024): hidden scrollbar, items keep their size,
 * and a fade at the inline-end edge signals more items. The fade covers only the end padding when nothing overflows.
 * Items inside must use the inset focus ring (`insetFocusRing`), and the list must call `scrollFocusedIntoView` on
 * focus so a partially visible item is scrolled fully into view. Only the mask's alpha matters, so any opaque colour
 * works as the gradient's solid stop.
 */
export const horizontalScrollerStyles = css`
  display: flex;
  overflow-x: auto;
  overscroll-behavior-x: contain;
  scrollbar-width: none;
  padding-inline-end: ${({ theme }) => theme.space.lg};
  scroll-padding-inline: ${({ theme }) => `${theme.layout.gutter.base} ${theme.space.lg}`};
  mask-image: linear-gradient(
    to right,
    ${({ theme }) => `${theme.colors.text} calc(100% - ${theme.sizes.scrollFade})`},
    transparent
  );

  &::-webkit-scrollbar {
    display: none;
  }

  [dir='rtl'] & {
    mask-image: linear-gradient(
      to left,
      ${({ theme }) => `${theme.colors.text} calc(100% - ${theme.sizes.scrollFade})`},
      transparent
    );
  }

  & > * {
    flex: none;
  }
`

/** Resets `horizontalScrollerStyles` (from 1024). */
export const scrollerResetStyles = css`
  overflow-x: visible;
  padding-inline-end: 0;
  scroll-padding-inline: 0;
  mask-image: none;

  [dir='rtl'] & {
    mask-image: none;
  }
`

export const PlainList = styled.ul`
  list-style: none;
  margin: 0;
  padding: 0;
`
