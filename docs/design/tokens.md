# Tokens: Gallery Editorial

> **Status: APPROVED** (direction 02, store owner, 2026-12-29). Implementation target: `src/shared/theme/theme.ts` and `src/shared/theme/GlobalStyle.ts`.
> Every value below is final for SCRUM-54. Existing token **names** are kept so feature pages compile; their **values** change as listed in [Mapping from the current theme](#11-mapping-from-the-current-theme).

Units: `rem` assumes the browser default root of 16px (the root font size is not changed). Pixel values in brackets are for reading only.

## 1. Colour

Semantic names, not palette names. Hex is upper-case here; any case is fine in code.

### 1.1 Surfaces

| Token | Hex | Role |
|---|---|---|
| `colors.background` | `#FAF7F2` | Page background ("paper"). Default control fill. |
| `colors.surface` | `#F1ECE4` | Panels: state messages, filter bars, admin sidebar, secondary-button hover. |
| `colors.surfaceMuted` | `#E4DCD0` | Image wells, placeholders, badges, admin current-nav fill, secondary-button active, disabled fill. |
| `colors.canvas` | `#FFFFFF` | **New.** Admin work area (dense tables read better on white). Not used on the storefront. |
| `colors.inverseSurface` | `#141414` | **New.** Ink sections: footer, editorial bands. |
| `colors.placeholder` | `#E4DCD0` | **New.** Image placeholder, light stop (same value as `surfaceMuted`, separate role). |
| `colors.placeholderDeep` | `#CFC4B4` | **New.** Image placeholder, deep stop of the gradient. Decorative only; never behind text. |

### 1.2 Text

| Token | Hex | Role |
|---|---|---|
| `colors.text` | `#141414` | Body text, headings, links (links are ink + underline; there is no blue). |
| `colors.textMuted` | `#5C5750` | Captions, help text, metadata, struck-through original price, result counts. |
| `colors.onPrimary` | `#FAF7F2` | Text and icons on `primary`. |
| `colors.onInverse` | `#FAF7F2` | **New.** Text on `inverseSurface`. |
| `colors.onInverseMuted` | `#B8B0A4` | **New.** Secondary text and footer links on `inverseSurface`. |
| `colors.disabledText` | `#6A645B` | **New.** Label of disabled buttons and controls (exempt from contrast, still 4.31:1). |

### 1.3 Borders and rules

| Token | Hex | Role |
|---|---|---|
| `colors.border` | `#80786D` | **Control border** (inputs, selects, size chips, steppers, option cards). Must reach 3:1. *Adjusted from the board's `#857D72`; see README → Adjustments.* |
| `colors.borderSubtle` | `#DDD5C9` | **New.** Decorative hairline: dividers, list rules, table row rules, panel outlines. Never the only boundary of a control. |
| `colors.borderStrong` | `#141414` | **New.** Ink rule: header bottom rule, editorial list top rule, secondary-button outline, info-notice bar. |
| `colors.borderInverse` | `#56524E` | **New.** Hairline on `inverseSurface` (footer bottom rule). Decorative. |

### 1.4 Actions

| Token | Hex | Role |
|---|---|---|
| `colors.primary` | `#141414` | Primary button fill, cart count badge, spinner arc. |
| `colors.primaryHover` | `#3A3631` | Primary button hover. |
| `colors.primaryActive` | `#000000` | **New.** Primary button pressed (`:active`). |
| `colors.disabledSurface` | `#E4DCD0` | **New.** Disabled button fill. |

The secondary button has no own colour tokens: paper fill (`background`), ink label and outline (`text`/`borderStrong`), `surface` on hover, `surfaceMuted` on active.

### 1.5 Accent and commerce

| Token | Hex | Role |
|---|---|---|
| `colors.accent` | `#7A2A25` | **New.** Oxblood. Sparingly: editorial index numerals, an occasional editorial link. Never for buttons, errors or large fills. |
| `colors.sale` | `#7A2A25` | Sale price. Always with the visually hidden "Sale price"/"Original price" text and the struck-through original (already in `Price`). |

### 1.6 Feedback

| Token | Hex | Role |
|---|---|---|
| `colors.danger` | `#9B2C22` | Error text, invalid control border, error icon. Always with an icon and text, never colour alone. |
| `colors.dangerSurface` | `#F6E8E4` | **New.** Error panel (`ErrorState`). |
| `colors.success` | `#2F5E3A` | **New.** Success text, icon and notice bar. |
| `colors.successSurface` | `#E7EEE3` | **New.** Success panel (`StateMessage tone="success"`). |
| `colors.info` | `#2E3A4A` | **New.** Refresh-error notice text and icon. |
| `colors.infoSurface` | `#ECE7DF` | **New.** Refresh-error notice background. |

### 1.7 Focus

| Token | Hex | Role |
|---|---|---|
| `colors.focus` | `#141414` | Focus ring on every light surface. *Changed from the old blue `#1f5fd1`.* |
| `colors.focusInverse` | `#FAF7F2` | **New.** Focus ring inside `inverseSurface` sections. |

See [§8 Focus ring](#8-focus-ring) for width, offset and the halo.

### 1.8 Measured contrast

Method: WCAG 2.x relative-luminance formula, computed from the hex values above (script run 2026-12-29). Thresholds: text 4.5:1 (all text here is treated as normal size, even when large); UI components, control boundaries and focus indicators 3:1. **51 required pairs, all pass. Lowest text pair 5.26:1** (muted text on `surfaceMuted`); **lowest UI pair 3.20:1** (control border on `surfaceMuted`). For non-text pairs, "AA" means the 3:1 requirement is met (there is no AAA level for non-text contrast).

| Use | Foreground | Background | Needs | Ratio | Result |
|---|---|---|---|---|---|
| Body text on page | `text` #141414 | `background` #FAF7F2 | text 4.5 | 17.24:1 | AAA |
| Text on surface panels | `text` #141414 | `surface` #F1ECE4 | text 4.5 | 15.67:1 | AAA |
| Text on muted surface (badges, admin current nav) | `text` #141414 | `surfaceMuted` #E4DCD0 | text 4.5 | 13.55:1 | AAA |
| Admin table text | `text` #141414 | `canvas` #FFFFFF | text 4.5 | 18.42:1 | AAA |
| Captions/help on page | `textMuted` #5C5750 | `background` #FAF7F2 | text 4.5 | 6.70:1 | AA |
| Captions on surface | `textMuted` #5C5750 | `surface` #F1ECE4 | text 4.5 | 6.09:1 | AA |
| Image-placeholder label / meta on muted surface | `textMuted` #5C5750 | `surfaceMuted` #E4DCD0 | text 4.5 | 5.26:1 | AA |
| Admin metadata | `textMuted` #5C5750 | `canvas` #FFFFFF | text 4.5 | 7.16:1 | AAA |
| Primary button label | `onPrimary` #FAF7F2 | `primary` #141414 | text 4.5 | 17.24:1 | AAA |
| Primary label, hover | `onPrimary` #FAF7F2 | `primaryHover` #3A3631 | text 4.5 | 11.22:1 | AAA |
| Primary label, active | `onPrimary` #FAF7F2 | `primaryActive` #000000 | text 4.5 | 19.65:1 | AAA |
| Secondary button label, hover | `text` #141414 | `surface` #F1ECE4 | text 4.5 | 15.67:1 | AAA |
| Secondary button label, active | `text` #141414 | `surfaceMuted` #E4DCD0 | text 4.5 | 13.55:1 | AAA |
| Accent/sale on page | `accent` #7A2A25 | `background` #FAF7F2 | text 4.5 | 8.99:1 | AAA |
| Accent/sale on surface | `accent` #7A2A25 | `surface` #F1ECE4 | text 4.5 | 8.17:1 | AAA |
| Sale in admin | `accent` #7A2A25 | `canvas` #FFFFFF | text 4.5 | 9.61:1 | AAA |
| Field error on page | `danger` #9B2C22 | `background` #FAF7F2 | text 4.5 | 7.08:1 | AAA |
| Field error in admin | `danger` #9B2C22 | `canvas` #FFFFFF | text 4.5 | 7.56:1 | AAA |
| Error text on surface | `danger` #9B2C22 | `surface` #F1ECE4 | text 4.5 | 6.43:1 | AA |
| Error panel text | `danger` #9B2C22 | `dangerSurface` #F6E8E4 | text 4.5 | 6.33:1 | AA |
| Title on error panel | `text` #141414 | `dangerSurface` #F6E8E4 | text 4.5 | 15.42:1 | AAA |
| Success notice | `success` #2F5E3A | `successSurface` #E7EEE3 | text 4.5 | 6.37:1 | AA |
| Success text on page | `success` #2F5E3A | `background` #FAF7F2 | text 4.5 | 7.06:1 | AAA |
| Refresh-error notice | `info` #2E3A4A | `infoSurface` #ECE7DF | text 4.5 | 9.37:1 | AAA |
| Footer/band text | `onInverse` #FAF7F2 | `inverseSurface` #141414 | text 4.5 | 17.24:1 | AAA |
| Footer links, muted | `onInverseMuted` #B8B0A4 | `inverseSurface` #141414 | text 4.5 | 8.58:1 | AAA |
| Disabled label (exempt) | `disabledText` #6A645B | `disabledSurface` #E4DCD0 | n/a | 4.31:1 | exempt |
| Muted text inside info notice | `textMuted` #5C5750 | `infoSurface` #ECE7DF | text 4.5 | 5.82:1 | AA |
| Muted text inside success panel | `textMuted` #5C5750 | `successSurface` #E7EEE3 | text 4.5 | 6.04:1 | AA |
| Muted text inside error panel | `textMuted` #5C5750 | `dangerSurface` #F6E8E4 | text 4.5 | 5.99:1 | AA |
| Inverse button label (ink on paper, on ink bands) | `text` #141414 | `onInverse` #FAF7F2 | text 4.5 | 17.24:1 | AAA |
| Input/control border on page | `border` #80786D | `background` #FAF7F2 | UI 3.0 | 4.07:1 | AA |
| Control border on surface | `border` #80786D | `surface` #F1ECE4 | UI 3.0 | 3.70:1 | AA |
| Control border in admin | `border` #80786D | `canvas` #FFFFFF | UI 3.0 | 4.35:1 | AA |
| Control border on muted surface | `border` #80786D | `surfaceMuted` #E4DCD0 | UI 3.0 | 3.20:1 | AA |
| Control border on error panel | `border` #80786D | `dangerSurface` #F6E8E4 | UI 3.0 | 3.64:1 | AA |
| Secondary button outline | `text` #141414 | `background` #FAF7F2 | UI 3.0 | 17.24:1 | AA |
| Invalid field border | `danger` #9B2C22 | `background` #FAF7F2 | UI 3.0 | 7.08:1 | AA |
| Invalid field border, admin | `danger` #9B2C22 | `canvas` #FFFFFF | UI 3.0 | 7.56:1 | AA |
| Success notice rule | `success` #2F5E3A | `successSurface` #E7EEE3 | UI 3.0 | 6.37:1 | AA |
| Info notice rule | `info` #2E3A4A | `infoSurface` #ECE7DF | UI 3.0 | 9.37:1 | AA |
| Focus ring on page | `focus` #141414 | `background` #FAF7F2 | UI 3.0 | 17.24:1 | AA |
| Focus ring on surface | `focus` #141414 | `surface` #F1ECE4 | UI 3.0 | 15.67:1 | AA |
| Focus ring on muted surface | `focus` #141414 | `surfaceMuted` #E4DCD0 | UI 3.0 | 13.55:1 | AA |
| Focus ring, admin | `focus` #141414 | `canvas` #FFFFFF | UI 3.0 | 18.42:1 | AA |
| Focus ring on error panel | `focus` #141414 | `dangerSurface` #F6E8E4 | UI 3.0 | 15.42:1 | AA |
| Focus ring on success notice | `focus` #141414 | `successSurface` #E7EEE3 | UI 3.0 | 15.56:1 | AA |
| Focus ring on info notice | `focus` #141414 | `infoSurface` #ECE7DF | UI 3.0 | 14.97:1 | AA |
| Focus ring on image placeholder tone | `focus` #141414 | `placeholderDeep` #CFC4B4 | UI 3.0 | 10.71:1 | AA |
| Focus ring on ink sections | `focusInverse` #FAF7F2 | `inverseSurface` #141414 | UI 3.0 | 17.24:1 | AA |
| Count badge (paper on ink) | `onPrimary` #FAF7F2 | `primary` #141414 | UI 3.0 | 17.24:1 | AA |
| Count badge shape vs page | `primary` #141414 | `background` #FAF7F2 | UI 3.0 | 17.24:1 | AA |
| Hairline (decorative, exempt) | `borderSubtle` #DDD5C9 | `background` #FAF7F2 | n/a | 1.36:1 | exempt |
| Footer hairline on ink (decorative, exempt) | `borderInverse` #56524E | `inverseSurface` #141414 | n/a | 2.38:1 | exempt |

Not measured as requirements (decorative or exempt): `borderSubtle` on paper (1.36:1) and `borderInverse` on ink (2.38:1) are decorative rules; `disabledText` on `disabledSurface` (4.31:1) is exempt under WCAG 1.4.3. `primaryActive` vs `primary` differ by only 1.14:1, which is fine because the pressed state is momentary feedback and not the only cue (the label and focus ring remain).

**Rules that keep these numbers true**
- Text never sits on `placeholderDeep` or on photography without a scrim. Any text over imagery needs its own measured pair (out of scope for SCRUM-54; there is no text-over-image component yet).
- `accent`/`sale` is never used on `inverseSurface` (it would fail). On ink, sale prices use `onInverse` plus the existing hidden text and strikethrough.
- `danger` is only used on `background`, `surface`, `canvas` and `dangerSurface` (all measured).
- Meaning is never colour-only: sale = hidden label + strikethrough; error = icon + text + `aria-invalid`; current navigation = underline (shape) + `aria-current`; success = icon + text; order statuses are written out.

## 2. Typography

### 2.1 Families and script selection

Two roles, each with one family per script. Script selection is done by `unicode-range` in `@font-face` (the browser downloads a file only when the page contains characters in its range), plus `:lang()` rules for metrics that differ per language.

| Role | Token | Hebrew + Latin | Arabic | CSS value (exact) |
|---|---|---|---|---|
| Text and UI | `fonts.body` | **Assistant** 400, 600 | **Noto Sans Arabic** 400, 600 | `'Assistant', 'Noto Sans Arabic', system-ui, -apple-system, 'Segoe UI', 'Noto Sans Hebrew', Arial, sans-serif` |
| Display | `fonts.display` | **Frank Ruhl Libre** 400, 500 | **Markazi Text** 500 | `'Frank Ruhl Libre', 'Markazi Text', 'Times New Roman', 'David', serif` |

How the stack resolves:
- **Latin and Hebrew** characters match the first family (Assistant / Frank Ruhl Libre), whose `@font-face` rules declare only the Latin and Hebrew ranges.
- **Arabic** characters are outside those ranges, so the browser falls through to the second family (Noto Sans Arabic / Markazi Text), whose `@font-face` rules declare only the Arabic range. Latin words, digits and the ₪ sign inside Arabic text stay in Assistant / Frank Ruhl Libre, which keeps prices and sizes identical across languages.
- The **system fallbacks** are used only while the web fonts load (`font-display: swap`) or if a file fails. `Segoe UI` and `Arial` cover Hebrew and Arabic on Windows; `system-ui`/`-apple-system` cover them on Apple and Android; `Times New Roman` covers Hebrew and Arabic for the serif.
- `Markazi Text` has only weight 500 loaded. Arabic display text requested at 400 renders at 500 (the only face). That is intended: Markazi 500 matches the colour of Frank Ruhl Libre 400.
- The **wordmark** (`brand.name`, currently Latin in all three locales) uses `fonts.display` at 500.

Unicode ranges used in the `@font-face` rules (from the Google Fonts subset definitions; exact strings are in fonts.md):
- `latin`: `U+0000-00FF, U+0131, U+0152-0153, U+02BB-02BC, U+02C6, U+02DA, U+02DC, U+0304, U+0308, U+0329, U+2000-206F, U+20AC, U+2122, U+2191, U+2193, U+2212, U+2215, U+FEFF, U+FFFD`
- `hebrew`: `U+0307-0308, U+0590-05FF, U+200C-2010, U+20AA, U+25CC, U+FB1D-FB4F` (note: **U+20AA ₪ is in this range**, so the small Hebrew file of Assistant also loads on English and Arabic pages that show prices; that is expected and budgeted)
- `arabic`: `U+0600-06FF, U+0750-077F, U+0870-0891, U+0897-08E1, U+08E3-08FF, U+200C-200E, U+2010-2011, U+204F, U+2E41, U+FB50-FDFF, U+FE70-FE74, U+FE76-FEFC`

### 2.2 Weights

| Token | Value | Use |
|---|---|---|
| `fontWeights.regular` | `400` | Body text, display text (serif). |
| `fontWeights.medium` | `600` | *Changed from 500.* Labels, nav, buttons, product meta. Only 400 and 600 of the sans are loaded, so 500 would render as 400 (Assistant) or synthesise; 600 is the board's "medium". |
| `fontWeights.bold` | `600` | *Changed from 700.* Prices, legends, strong text. Equal to `medium` on purpose: the direction has one strong weight; hierarchy comes from size and the serif, not from extra weights. No 700 file is loaded, so 700 must not be used. |
| `fontWeights.display` | `400` | **New.** Serif titles. |
| `fontWeights.displayMedium` | `500` | **New.** Wordmark, small serif titles (`fontSizes.xl` group titles). |

### 2.3 Size scale

`html` stays at 16px. Body text is `fontSizes.md` (17px). Responsive sizes use `clamp()`; the min applies at 360px, the max is reached around 1280px.

| Token | Value | px (360 → 1280+) | Line height | Family / weight | Use |
|---|---|---|---|---|---|
| `fontSizes.xs` | `0.8125rem` | 13 | 1.4 | sans 600 | **New.** Tracked Latin labels: department nav, button labels (Latin), badges, kicker, table headers. |
| `fontSizes.sm` | `0.9375rem` | 15 | 1.5 | sans 400 | Help text, captions, product meta, Hebrew/Arabic nav and labels. |
| `fontSizes.md` | `1.0625rem` | 17 | 1.6 (`normal`) | sans 400 | Body, controls, Hebrew/Arabic button labels. |
| `fontSizes.lg` | `1.25rem` | 20 | 1.5 | sans 400 or serif 400 | Lead text, product names on cards (serif), legends. |
| `fontSizes.xl` | `1.75rem` | 28 | 1.2 (`tight`) | serif 500 or sans 600 | State titles (serif), group titles, large price. |
| `fontSizes.xxl` | `clamp(1.75rem, 1.2rem + 1.8vw, 2.5rem)` | 28 → 40 | 1.15 (`heading`) | serif 400 | Section titles. |
| `fontSizes.display` | `clamp(2rem, 1.2rem + 2.8vw, 3.5rem)` | 32 → 56 | 1.05 (`display`) | serif 400 | Page titles (`PageTitle`). |
| `fontSizes.hero` | `clamp(2.5rem, 1.2rem + 4.4vw, 4.5rem)` | 40 → 72 | 1.05 (`display`) | serif 400 | **New.** Editorial hero headline only. |
| `fontSizes.badge` | `0.75rem` | 12 | 1 (`none`) | sans 600 | **New.** Cart count badge digits only. |

### 2.4 Line heights

| Token | Value | Use |
|---|---|---|
| `lineHeights.none` | `1` | **New.** Single-line glyph boxes: the count badge. |
| `lineHeights.display` | `1.05` | **New.** Serif page titles and hero (Latin/Hebrew). |
| `lineHeights.heading` | `1.15` | **New.** Serif section titles. |
| `lineHeights.tight` | `1.2` | Sans headings, state titles, badges, multi-line nav items. *Unchanged.* |
| `lineHeights.snug` | `1.35` | **New.** Product names on cards. |
| `lineHeights.relaxed` | `1.5` | **New.** Help text under form controls (`FieldHint`). |
| `lineHeights.normal` | `1.6` | Body text. *Changed from 1.5.* |
| `lineHeights.displayArabic` | `1.4` | **New.** Any serif display text under `:lang(ar)` (replaces `display` and `heading`). |
| `lineHeights.bodyArabic` | `1.8` | **New.** Body text under `:lang(ar)` (replaces `normal`). |

### 2.5 Letter-spacing and case

| Token | Value | Use |
|---|---|---|
| `letterSpacing.none` | `0` | Default. **Always 0 for Hebrew and Arabic.** |
| `letterSpacing.display` | `-0.01em` | Serif titles in Latin. |
| `letterSpacing.label` | `0.12em` | Uppercase button labels and badges in Latin. |
| `letterSpacing.nav` | `0.14em` | Uppercase department nav in Latin. |
| `letterSpacing.wordmark` | `0.16em` | Wordmark and kicker (uppercase), from 420px. |
| `letterSpacing.wordmarkCompact` | `0.05em` | **New.** Wordmark below 420px (see components.md → Wordmark). |

**Script rules (mandatory, apply in GlobalStyle or per component):**
- Uppercase (`text-transform: uppercase`) and positive tracking are **Latin-only**. Under `:lang(he)` and `:lang(ar)` set `letter-spacing: 0` and `text-transform: none`. Hebrew has no case; letter-spacing breaks Arabic joining.
- Because Hebrew and Arabic labels are not uppercased, they are set one step larger to keep the same visual weight: nav `xs` → `sm`; button `xs` → `md`; badge stays `xs`.
- Under `:lang(ar)`: body `line-height: 1.8`; serif display `line-height: 1.4` and **font-size × 1.06** (`typography.arabicDisplayScale`), because Markazi Text has a smaller x-height than Frank Ruhl Libre.
- Prices, quantities, order numbers and counts use `font-variant-numeric: tabular-nums`.
- The page `lang` comes from `<html lang>` (set by the app on language switch), so `:lang()` selectors follow the UI language. Inline content in another language (e.g. a Latin product name) keeps the page rules; this is accepted.

### 2.6 Text decoration

| Token | Value | Use |
|---|---|---|
| `textDecoration.thickness` | `1px` | Default underline on links, nav and tertiary buttons. |
| `textDecoration.thicknessHover` | `2px` | Tertiary button hover. |
| `textDecoration.offset` | `0.2em` | Default `text-underline-offset` (links, wordmark hover). |
| `textDecoration.offsetButton` | `0.25em` | Tertiary button underline. |
| `textDecoration.offsetNav` | `0.5em` | Department nav hover/current underline. |

## 3. Spacing

4px base. Existing keys keep their values (feature pages depend on them); new keys add the editorial rhythm.

| Token | Value | px | Use |
|---|---|---|---|
| `space.xxs` | `0.25rem` | 4 | Icon-to-text gaps, tight stacks. |
| `space.xs` | `0.5rem` | 8 | Inline gaps, small padding. |
| `space.sm` | `0.75rem` | 12 | Field internals, list gaps. |
| `space.md` | `1rem` | 16 | Default gap, mobile gutter, grid column gap (mobile). |
| `space.lg` | `1.5rem` | 24 | Card padding, nav gap (mobile). |
| `space.xl` | `2rem` | 32 | Tablet gutter, grid column gap (desktop). |
| `space.xxl` | `3rem` | 48 | State message padding, block spacing. |
| `space.xl2` | `2.5rem` | 40 | **New.** Desktop gutter, grid row gap (mobile), footer padding, desktop nav gap. |
| `space.xxxl` | `4rem` | 64 | **New.** Section spacing (mobile), editorial list margin. |
| `space.section` | `6rem` | 96 | **New.** Section spacing (desktop). |
| `space.sectionLg` | `9rem` | 144 | **New.** Hero-to-content spacing on large screens. Use sparingly. |

## 4. Radii

| Token | Value | Use |
|---|---|---|
| `radii.none` | `0` | **New.** Explicit square. |
| `radii.sm` | `0` | *Changed from 4px.* |
| `radii.md` | `0` | *Changed from 8px.* |
| `radii.lg` | `0` | *Changed from 12px.* |
| `radii.pill` | `0` | *Changed from 999px.* Legacy name: buttons, status badges, quantity steppers and chips in feature pages become square, as the direction requires. |
| `radii.circle` | `999px` | **New. The only exception.** Cart count badge, colour dots, spinner, status dots. Use `50%` for elements with equal width and height. |

## 5. Borders and rules

| Token | Value | Use |
|---|---|---|
| `borders.hairline` | `1px` | **New.** Default width of every rule and control border. |
| `borders.strong` | `2px` | **New.** Invalid control (drawn as 1px border + 1px inset shadow so the box does not grow), active admin nav bar. |
| `borders.bar` | `4px` | **New.** Inline-start bar of notices (`border-inline-start`). |

Patterns: header bottom = `1px solid borderStrong`; dividers and table rows = `1px solid borderSubtle`; controls = `1px solid border`; secondary button = `1px solid borderStrong`; editorial list = `1px solid borderStrong` top, `1px solid borderSubtle` between rows.

## 6. Shadows and elevation

| Token | Value | Use |
|---|---|---|
| `shadows.card` | `none` | *Changed.* No card shadows. Feature pages that set `box-shadow: theme.shadows.card` on hover now get none; hover feedback comes from underline / image zoom. |
| `shadows.overlay` | `none` | **New.** Overlays (future drawers, menus) use a 1px `borderStrong` edge on `background` instead of a shadow. |

## 7. Breakpoints, media queries and layout

### 7.1 Breakpoints (mobile-first, `min-width`)

| Token | px | Layout change |
|---|---|---|
| `xs` | 360 | Base design width (smallest supported). Styles without a media query are the 360 design; `media.xs` exists for completeness. |
| `sm` | 480 | **Legacy.** Kept only for the six feature files that use `media.sm`. Do not use in new work. |
| `md` | 768 | Header text labels for account/cart; 3-column grids; admin tables as tables; tablet gutter. |
| `lg` | 1024 | Centred masthead header with nav row below; 4-column grids (or 3 editorial); admin sidebar; desktop grid gaps. |
| `xl` | 1280 | Wider gutters and nav gap. |
| `xxl` | 1440 | Content reaches `layout.maxWidth`; only gutters grow beyond. |

The `media` object has these extra queries besides the six breakpoints (`media.xs` … `media.xxl`):

| Query | Value | Use |
|---|---|---|
| `media.wordmarkRegular` | `@media (min-width: 420px)` | A component-level query, not a layout breakpoint. From 420px the header wordmark uses `fontSizes.md` with `letterSpacing.wordmark`; below that it uses `fontSizes.sm` with `wordmarkCompact`. The 420 value is a private constant in `theme.ts` and is not part of `breakpoints`. |
| `media.hover` | `@media (hover: hover)` | Hover effects that move or scale content, such as the image zoom. |
| `media.reducedMotion` | `@media (prefers-reduced-motion: reduce)` | Motion opt-outs. |

### 7.2 Layout tokens

| Token | Value | Use |
|---|---|---|
| `layout.maxWidth` | `1440px` | *Changed from 1200px.* Max width of the shell container (header, main, footer). |
| `layout.gutter.base` | `1rem` (16) | **New.** Container `padding-inline` below 768. |
| `layout.gutter.md` | `2rem` (32) | **New.** 768–1279. |
| `layout.gutter.xl` | `2.5rem` (40) | **New.** 1280 and up. |
| `layout.readingWidth` | `72ch` | **New.** Max width of running text and lead paragraphs. |
| `layout.gridGap.base` | `2.5rem 1rem` | **New.** `ResponsiveGrid` row/column gap below 1024 (products need vertical air for name + price). |
| `layout.gridGap.lg` | `3.5rem 2rem` | **New.** `ResponsiveGrid` row/column gap from 1024. |
| `layout.adminSidebar` | `232px` | **New.** Admin sidebar width from 1024. |
| `layout.controlHeight` | `48px` | **New.** Text inputs and selects. |
| `layout.buttonHeight` | `52px` | **New.** Default button height. |
| `layout.buttonHeightSm` | `44px` | **New.** Compact button (admin toolbars, header utilities). |
| `layout.touchTarget` | `44px` | **New.** Minimum hit area for any interactive element. |
| `layout.viewportHeight` | `100vh` | **New.** Full-height shells (admin grid and sticky sidebar). |
| `layout.pageLoadingMinHeight` | `50vh` | **New.** Minimum block size of `PageLoading`, which stops the footer jumping during lazy route loads. |

### 7.3 Component sizes (`sizes.*`)

**New.** These are the fixed component dimensions from components.md. They are tokens so that components hold no literal sizes.

| Token | Value | Use |
|---|---|---|
| `sizes.icon` | `20px` | Default icon (header, buttons). |
| `sizes.iconInline` | `18px` | Inline icons in `FieldMessage` and `RefreshErrorNotice`. |
| `sizes.iconState` | `40px` | `StateMessage` success/error icon. |
| `sizes.iconStroke` | `1.6` | Stroke width of default icons. |
| `sizes.iconStrokeState` | `1.2` | Stroke width of the 40px state icons. |
| `sizes.spinner` | `24px` | `LoadingState` spinner. |
| `sizes.spinnerBorder` | `2px` | Spinner ring width. |
| `sizes.badge` | `20px` | Cart count badge height and minimum inline size. |
| `sizes.badgePaddingInline` | `5px` | Badge padding for 2–3 digit counts. |
| `sizes.chevron` | `16px` | Select chevron (language switcher, `Select`). |
| `sizes.chevronInset` | `10px` | Chevron distance from the inline-end edge. |
| `sizes.inlineIconNudge` | `2px` | Block-start nudge that centres an inline icon on the first text line. |
| `sizes.scrollFade` | `24px` | Inline-end fade of horizontal scrollers. |
| `sizes.navItemMaxInline` | `12em` | Department nav item wrap width below 1024. |
| `sizes.navItemMaxInlineLg` | `16em` | Department nav item wrap width from 1024. |
| `sizes.footerColumnMin` | `10rem` | Footer column `minmax()` minimum. |
| `sizes.footerColumnsMaxInline` | `40rem` | Footer columns block width from 1024. |
| `sizes.stateDescriptionMaxInline` | `40ch` | `StateMessage` description measure. |
| `sizes.textAreaMinHeight` | `6rem` | `TextArea` minimum height. |

Images: product imagery uses `aspect-ratio: 3 / 4` (the existing `ImageWithFallback` default); editorial hero `4 / 5`. Placeholders use `linear-gradient(165deg, placeholder, placeholderDeep)`.

## 8. Focus ring

| Token | Value |
|---|---|
| `focusRing.width` | `2px` |
| `focusRing.style` | `solid` |
| `focusRing.offset` | `3px` |
| `focusRing.halo` | `3px` (box-shadow spread) |
| `focusRing.insetOffset` | `-2px` (inside horizontal scrollers, no halo) |
| colour | `colors.focus` (`#141414`) on light surfaces; `colors.focusInverse` (`#FAF7F2`) inside `inverseSurface` |
| halo | `0 0 0 3px` in the surface colour (paper on light, ink on inverse) via `box-shadow`, filling the offset gap so the ring stays visible over images and placeholders |

Implementation (GlobalStyle), using CSS custom properties so ink sections can flip the colours without new components:

```css
:root { --focus-ring: <colors.focus>; --focus-halo: <colors.background>; }
:focus-visible {
  outline: 2px solid var(--focus-ring);
  outline-offset: 3px;
  box-shadow: 0 0 0 3px var(--focus-halo);
}
/* any ink section (footer, editorial band) */
[data-surface='inverse'] { --focus-ring: <colors.focusInverse>; --focus-halo: <colors.inverseSurface>; }
/* admin work area */
[data-surface='canvas'] { --focus-halo: <colors.canvas>; }
```

Contrast of the ring against every surface it can sit on (all ≥ 3:1, see §1.8): paper 17.24, surface 15.67, surfaceMuted 13.55, canvas 18.42, dangerSurface 15.42, successSurface 15.56, infoSurface 14.97, placeholderDeep 10.71; inverse ring on ink 17.24. The halo is not counted toward contrast; it only guarantees separation over images.

Inside horizontal scrollers (department nav on mobile, admin nav on mobile), `overflow` clips the outer ring. There, use `outline-offset: focusRing.insetOffset` (`-2px`) and no halo (an inset ring, still ink on paper, 17.24:1). Feature pages that still set `outline: 3px solid theme.colors.focus; outline-offset: 2px` stay compliant (ink, 3px) and are aligned when those pages are redesigned.

## 9. Motion

| Token | Value | Use |
|---|---|---|
| `motion.duration.fast` | `200ms` | Colour, underline and border changes on hover/focus. |
| `motion.duration.base` | `320ms` | Menus, drawers, fades. |
| `motion.duration.slow` | `700ms` | Image fade-in, the 1.03 image zoom on card hover. |
| `motion.easing.editorial` | `cubic-bezier(0.22, 1, 0.36, 1)` | Default ease-out for everything. |
| `motion.duration.spin` | `800ms` | **New.** One spinner rotation. |
| `motion.easing.linear` | `linear` | Spinner rotation only. |
| `motion.imageZoom` | `1.03` | Card image scale on hover (`(hover: hover)` devices only). |

Rules: animate only `opacity`, `transform`, `color`, `background-color`, `border-color`, `text-decoration-color`. Nothing auto-advances. Never delay access to an action.

**Reduced motion** (`media.reducedMotion` = `@media (prefers-reduced-motion: reduce)`): keep the existing global rule (animations and transitions ≈ 0ms) and add `animation-iteration-count: 1` and `scroll-behavior: auto` (all `!important`). The iteration count matters: a 0.01ms infinite animation still loops, so without it the spinner keeps spinning. In addition: no image zoom (`transform: none`), reveals are instant, and the spinner's rotation stops, so `LoadingState` must show a **visible text label** (components.md) so loading is still communicated.

## 10. Z-index

Only what the current UI needs; no sticky header in this story.

| Token | Value | Use |
|---|---|---|
| `zIndex.base` | `0` | Default. |
| `zIndex.raised` | `1` | Card link overlay (`::after`) above the image, badges on images. |
| `zIndex.overlay` | `900` | Reserved for future drawers/dialogs. |
| `zIndex.skipLink` | `1000` | The skip link when focused (currently a literal `10`). |

## 11. Mapping from the current theme

Every existing key keeps its name. "Same" = value unchanged.

| Key | Old value | New value | Note |
|---|---|---|---|
| `colors.background` | `#ffffff` | `#FAF7F2` | paper |
| `colors.surface` | `#f6f5f3` | `#F1ECE4` | deep paper |
| `colors.surfaceMuted` | `#ebe9e5` | `#E4DCD0` | tone |
| `colors.text` | `#1b1a1f` | `#141414` | ink |
| `colors.textMuted` | `#55525c` | `#5C5750` | |
| `colors.border` | `#dcd9d4` | `#80786D` | now the **control** border (3:1); decorative rules move to `borderSubtle` |
| `colors.primary` | `#1b1a1f` | `#141414` | |
| `colors.primaryHover` | `#3a3840` | `#3A3631` | |
| `colors.onPrimary` | `#ffffff` | `#FAF7F2` | |
| `colors.sale` | `#b0261c` | `#7A2A25` | oxblood |
| `colors.danger` | `#b0261c` | `#9B2C22` | now distinct from sale |
| `colors.focus` | `#1f5fd1` | `#141414` | ink ring, 2px + 3px offset |
| `space.*` (xxs…xxl) | | Same | new keys added |
| `fonts.body` | system stack | Assistant + Noto Sans Arabic + system fallbacks | `fonts.display` added |
| `fontSizes.sm` | `0.875rem` | `0.9375rem` | |
| `fontSizes.md` | `1rem` | `1.0625rem` | |
| `fontSizes.lg` | `1.125rem` | `1.25rem` | |
| `fontSizes.xl` | `1.375rem` | `1.75rem` | |
| `fontSizes.xxl` | `1.75rem` | `clamp(1.75rem, 1.2rem + 1.8vw, 2.5rem)` | |
| `fontSizes.display` | `2.25rem` | `clamp(2rem, 1.2rem + 2.8vw, 3.5rem)` | `PageTitle` no longer needs its own media query |
| `fontWeights.regular` | `400` | Same | |
| `fontWeights.medium` | `500` | `600` | |
| `fontWeights.bold` | `700` | `600` | |
| `lineHeights.tight` | `1.2` | Same | |
| `lineHeights.normal` | `1.5` | `1.6` | |
| `radii.sm` / `md` / `lg` / `pill` | 4 / 8 / 12 / 999px | `0` / `0` / `0` / `0` | `radii.circle` added for the exceptions |
| `shadows.card` | two soft shadows | `none` | |
| `layout.maxWidth` | `1200px` | `1440px` | |
| `breakpoints` / `media` sm, md, lg, xl | 480/768/1024/1280 | Same | `xs` 360 and `xxl` 1440 added |

## 12. `theme.ts` (implemented)

This is a verbatim copy of `src/shared/theme/theme.ts` as implemented, synced on 2026-12-29. If the two ever differ, the code is correct and this copy needs updating. `AppTheme = typeof theme` and the `styled.d.ts` augmentation are unchanged.

```ts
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
```

## 13. GlobalStyle changes (`src/shared/theme/GlobalStyle.ts`)

Keep everything that is there (box-sizing, text-size-adjust, margin resets, `img`, `a`, reduced-motion) and change or add:

1. `html { color-scheme: light; }`
2. `body`: `font-family: fonts.body`, `font-size: fontSizes.md`, `line-height: lineHeights.normal`, `color: colors.text`, `background: colors.background`, `font-weight: fontWeights.regular`.
3. `:lang(ar) body` (or `html:lang(ar) body`): `line-height: lineHeights.bodyArabic`.
4. `a { color: inherit; text-underline-offset: 0.2em; text-decoration-thickness: 1px; }`
5. `h1, h2, h3, h4, p, ul, ol, figure, dl, dd { margin: 0 }` (extends the current list).
6. The focus rules and custom properties from §8 (replaces the current 3px blue `:focus-visible`).
7. `:is(:lang(he), :lang(ar))` helpers are applied per component (see components.md); there is no global `letter-spacing` reset because the default is already 0.
8. Reduced motion: add `animation-iteration-count: 1 !important` and `scroll-behavior: auto !important` to the existing rule.
9. The `@font-face` rules from fonts.md (in GlobalStyle or a `fonts.css` imported once from `main.tsx`; fonts.md recommends the CSS file so Vite fingerprints the woff2 URLs).
