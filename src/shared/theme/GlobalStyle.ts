import { createGlobalStyle } from 'styled-components'

/** Global base styles of the Gallery Editorial design system (docs/design/tokens.md §13). Fonts: ./fonts.css. */
export const GlobalStyle = createGlobalStyle`
  *, *::before, *::after {
    box-sizing: border-box;
  }

  :root {
    --focus-ring: ${({ theme }) => theme.colors.focus};
    --focus-halo: ${({ theme }) => theme.colors.background};
  }

  html {
    color-scheme: light;
    -webkit-text-size-adjust: 100%;
  }

  body {
    margin: 0;
    font-family: ${({ theme }) => theme.fonts.body};
    font-size: ${({ theme }) => theme.fontSizes.md};
    font-weight: ${({ theme }) => theme.fontWeights.regular};
    line-height: ${({ theme }) => theme.lineHeights.normal};
    color: ${({ theme }) => theme.colors.text};
    background: ${({ theme }) => theme.colors.background};
    -webkit-font-smoothing: antialiased;
  }

  html:lang(ar) body {
    line-height: ${({ theme }) => theme.lineHeights.bodyArabic};
  }

  h1, h2, h3, h4, p, ul, ol, figure, dl, dd {
    margin: 0;
  }

  img {
    display: block;
    max-width: 100%;
  }

  a {
    color: inherit;
    text-underline-offset: ${({ theme }) => theme.textDecoration.offset};
    text-decoration-thickness: ${({ theme }) => theme.textDecoration.thickness};
  }

  :focus-visible {
    outline: ${({ theme }) => `${theme.focusRing.width} ${theme.focusRing.style}`} var(--focus-ring);
    outline-offset: ${({ theme }) => theme.focusRing.offset};
    box-shadow: 0 0 0 ${({ theme }) => theme.focusRing.halo} var(--focus-halo);
  }

  /* Ink sections (footer, editorial bands) flip the ring to paper on ink. */
  [data-surface='inverse'] {
    --focus-ring: ${({ theme }) => theme.colors.focusInverse};
    --focus-halo: ${({ theme }) => theme.colors.inverseSurface};
  }

  /* Admin work area. */
  [data-surface='canvas'] {
    --focus-halo: ${({ theme }) => theme.colors.canvas};
  }

  @media (prefers-reduced-motion: reduce) {
    *, *::before, *::after {
      animation-duration: 0.01ms !important;
      animation-iteration-count: 1 !important;
      transition-duration: 0.01ms !important;
      scroll-behavior: auto !important;
    }
  }
`
