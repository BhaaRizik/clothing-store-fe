/**
 * Design tokens implementing the approved Gallery Editorial direction (SCRUM-54). Source of truth:
 * docs/design/tokens.md (values, measured contrast, mapping from the previous theme). Existing key names are kept so
 * feature pages compile; only values changed and keys were added.
 */
export const breakpoints = {
  xs: 360,
  /** Legacy (pre-SCRUM-54). Used by existing feature pages only; do not use in new work. */
  sm: 480,
  md: 768,
  lg: 1024,
  xl: 1280,
  xxl: 1440,
} as const

/** Width from which the header wordmark uses its regular size and tracking (components.md → Wordmark). */
const WORDMARK_REGULAR_FROM = 420

/** Mobile-first media queries: `${media.md} { ... }` */
export const media = {
  xs: `@media (min-width: ${breakpoints.xs}px)`,
  sm: `@media (min-width: ${breakpoints.sm}px)`,
  md: `@media (min-width: ${breakpoints.md}px)`,
  lg: `@media (min-width: ${breakpoints.lg}px)`,
  xl: `@media (min-width: ${breakpoints.xl}px)`,
  xxl: `@media (min-width: ${breakpoints.xxl}px)`,
  /** Component-level query: the wordmark is compact below 420px. */
  wordmarkRegular: `@media (min-width: ${WORDMARK_REGULAR_FROM}px)`,
  hover: '@media (hover: hover)',
  reducedMotion: '@media (prefers-reduced-motion: reduce)',
} as const

export const theme = {
  colors: {
    // surfaces
    background: '#FAF7F2',
    surface: '#F1ECE4',
    surfaceMuted: '#E4DCD0',
    canvas: '#FFFFFF',
    inverseSurface: '#141414',
    placeholder: '#E4DCD0',
    placeholderDeep: '#CFC4B4',
    // text
    text: '#141414',
    textMuted: '#5C5750',
    onPrimary: '#FAF7F2',
    onInverse: '#FAF7F2',
    onInverseMuted: '#B8B0A4',
    disabledText: '#6A645B',
    // borders
    border: '#80786D',
    borderSubtle: '#DDD5C9',
    borderStrong: '#141414',
    borderInverse: '#56524E',
    // actions
    primary: '#141414',
    primaryHover: '#3A3631',
    primaryActive: '#000000',
    disabledSurface: '#E4DCD0',
    // accent and commerce
    accent: '#7A2A25',
    sale: '#7A2A25',
    // feedback
    danger: '#9B2C22',
    dangerSurface: '#F6E8E4',
    success: '#2F5E3A',
    successSurface: '#E7EEE3',
    info: '#2E3A4A',
    infoSurface: '#ECE7DF',
    // focus
    focus: '#141414',
    focusInverse: '#FAF7F2',
  },
  space: {
    xxs: '0.25rem',
    xs: '0.5rem',
    sm: '0.75rem',
    md: '1rem',
    lg: '1.5rem',
    xl: '2rem',
    xxl: '3rem',
    xl2: '2.5rem',
    xxxl: '4rem',
    section: '6rem',
    sectionLg: '9rem',
  },
  fonts: {
    body: "'Assistant', 'Noto Sans Arabic', system-ui, -apple-system, 'Segoe UI', 'Noto Sans Hebrew', Arial, sans-serif",
    display: "'Frank Ruhl Libre', 'Markazi Text', 'Times New Roman', 'David', serif",
  },
  fontSizes: {
    xs: '0.8125rem',
    sm: '0.9375rem',
    md: '1.0625rem',
    lg: '1.25rem',
    xl: '1.75rem',
    xxl: 'clamp(1.75rem, 1.2rem + 1.8vw, 2.5rem)',
    display: 'clamp(2rem, 1.2rem + 2.8vw, 3.5rem)',
    hero: 'clamp(2.5rem, 1.2rem + 4.4vw, 4.5rem)',
    /** Cart count badge (components.md §1.6). */
    badge: '0.75rem',
  },
  fontWeights: {
    regular: 400,
    medium: 600,
    bold: 600,
    display: 400,
    displayMedium: 500,
  },
  lineHeights: {
    /** Badges and other single-line glyph boxes. */
    none: 1,
    display: 1.05,
    heading: 1.15,
    tight: 1.2,
    snug: 1.35,
    /** Help text under form controls. */
    relaxed: 1.5,
    normal: 1.6,
    displayArabic: 1.4,
    bodyArabic: 1.8,
  },
  letterSpacing: {
    none: '0',
    display: '-0.01em',
    label: '0.12em',
    nav: '0.14em',
    wordmark: '0.16em',
    /** Wordmark below 420px. */
    wordmarkCompact: '0.05em',
  },
  typography: {
    /** Arabic serif display (Markazi Text) is set 6% larger to match Frank Ruhl Libre. */
    arabicDisplayScale: 1.06,
  },
  textDecoration: {
    thickness: '1px',
    thicknessHover: '2px',
    offset: '0.2em',
    offsetButton: '0.25em',
    offsetNav: '0.5em',
  },
  radii: {
    none: '0',
    sm: '0',
    md: '0',
    lg: '0',
    /** Legacy name: square in Gallery Editorial. */
    pill: '0',
    /** The only rounded shape: count badge, colour dots, spinner. */
    circle: '999px',
  },
  borders: {
    hairline: '1px',
    strong: '2px',
    bar: '4px',
  },
  shadows: {
    card: 'none',
    overlay: 'none',
  },
  focusRing: {
    width: '2px',
    style: 'solid',
    offset: '3px',
    halo: '3px',
    /** Inset ring inside horizontal scrollers, where `overflow` would clip an outside ring. */
    insetOffset: '-2px',
  },
  motion: {
    duration: { fast: '200ms', base: '320ms', slow: '700ms', spin: '800ms' },
    easing: { editorial: 'cubic-bezier(0.22, 1, 0.36, 1)', linear: 'linear' },
    imageZoom: 1.03,
  },
  zIndex: {
    base: 0,
    raised: 1,
    overlay: 900,
    skipLink: 1000,
  },
  layout: {
    maxWidth: '1440px',
    gutter: { base: '1rem', md: '2rem', xl: '2.5rem' },
    readingWidth: '72ch',
    gridGap: { base: '2.5rem 1rem', lg: '3.5rem 2rem' },
    adminSidebar: '232px',
    controlHeight: '48px',
    buttonHeight: '52px',
    buttonHeightSm: '44px',
    touchTarget: '44px',
    viewportHeight: '100vh',
    /** Space kept for lazy route loads so the footer does not jump (PageLoading). */
    pageLoadingMinHeight: '50vh',
  },
  /** Component dimensions from docs/design/components.md, kept here so components hold no literal sizes. */
  sizes: {
    icon: '20px',
    iconInline: '18px',
    iconState: '40px',
    iconStroke: 1.6,
    iconStrokeState: 1.2,
    spinner: '24px',
    spinnerBorder: '2px',
    badge: '20px',
    badgePaddingInline: '5px',
    chevron: '16px',
    chevronInset: '10px',
    /** Inline-start nudge of an inline icon so it centres on the first text line. */
    inlineIconNudge: '2px',
    /** Fade at the inline-end of horizontal scrollers. */
    scrollFade: '24px',
    navItemMaxInline: '12em',
    navItemMaxInlineLg: '16em',
    footerColumnMin: '10rem',
    footerColumnsMaxInline: '40rem',
    stateDescriptionMaxInline: '40ch',
    textAreaMinHeight: '6rem',
  },
  breakpoints,
} as const

export type AppTheme = typeof theme
