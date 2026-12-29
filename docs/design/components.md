# Components: Gallery Editorial

> **Status: APPROVED** (direction 02, store owner, 2026-12-29). Scope: SCRUM-54 restyles the shared shell and the shared UI primitives only. Feature pages are **not** redesigned; they pick up the new token values automatically.
> All values reference [tokens.md](tokens.md). No literal colours, sizes or durations in components; if a value is missing, add a token there first.

## 0. Conventions for every component

- **Logical properties only** (`margin-inline-start`, `padding-inline`, `inset-inline-end`, `border-inline-start`, `text-align: start`). Nothing in this file needs a separate RTL stylesheet except direction-aware icons and gradient masks, which are called out.
- **Script rules** (tokens.md §2.5): uppercase and positive tracking only for Latin. Every component that sets `text-transform: uppercase` or `letter-spacing > 0` also sets, under `&:is(:lang(he), :lang(ar))`, `text-transform: none; letter-spacing: 0;` and bumps the size one step where this file says so. Serif display text under `:lang(ar)` uses `lineHeights.displayArabic` and `× typography.arabicDisplayScale`.
- **States** for every interactive element: default, hover (only under `media.hover` when it changes layout or images; colour hovers may apply everywhere), active, focus-visible (the global ring, tokens.md §8), disabled where applicable.
- **Touch targets** ≥ `layout.touchTarget` (44px) in both dimensions, including icon-only links.
- **Long strings**: nothing truncates with an ellipsis. Text wraps (`overflow-wrap: anywhere` on names, `text-wrap: balance` on titles and multi-line nav items).
- **Transitions**: `motion.duration.fast` + `motion.easing.editorial` on colour/border/background/text-decoration; reduced motion handled globally.
- **Icons**: new shared folder `src/shared/components/icons/` with small inline-SVG components (24 viewBox, rendered 20px, `stroke: currentColor`, `stroke-width: 1.6`, round caps/joins, `aria-hidden="true"`, `focusable="false"`): `AccountIcon` (person), `BagIcon`, `SignOutIcon`, `ChevronIcon` (flips with `:dir(rtl)` / `[dir='rtl'] &` via `transform: scaleX(-1)`), `AlertIcon`, `CheckIcon`, `InfoIcon`. Icons are always decorative; the accessible name comes from text. Where a styled element is exported and used directly by feature code (`FieldMessage`, `RefreshErrorNotice`), draw the icon with a CSS `::before` and an SVG `mask-image` so every usage gets it without markup changes.

### New optional props and exports (APIs otherwise unchanged)

| Component | Addition | Default | Why |
|---|---|---|---|
| `Button`, `ButtonLink` | `variant` gains `'tertiary'` | `'primary'` (unchanged) | Underlined text action (board "button link"). |
| `Button`, `ButtonLink` | `size?: 'md' \| 'sm'` | `'md'` | 44px compact buttons for admin toolbars and the admin account area. |
| `StateMessage` | `tone?: 'neutral' \| 'success' \| 'error'` | `'neutral'` | Success tone (requested) and the error panel used by `ErrorState`. |
| `PageTitle` | `$size?: 'page' \| 'compact'` (transient, it is a styled `h1`) | `'page'` | Admin pages need a smaller title than storefront pages. |
| `FormField.tsx` | new export `Select` (styled `select` with the shared control styles and chevron) | n/a | Consistent selects; `LanguageSwitcher` and admin filters can adopt it. |
| `src/shared/components/icons/*` | new | n/a | See above. |
| `features/categories` | new public component `CategoryNavLinks` (exported from `index.ts`) | n/a | Header and footer department links from `useCategories`, following the `AccountNav` pattern (renders `<li>` items). |
| `app/layouts` | new `SkipLink` (moved out of `RootLayout`, reused by `AdminLayout`) | n/a | The admin shell has no skip link today. |

`ErrorState`, `LoadingState`, `PageLoading`, `RefreshErrorNotice`, `ResponsiveGrid`, `LanguageSwitcher`, `CartLink`, `AccountNav` keep their props exactly.

### New i18n keys (namespace `common`)

| Key | en | he | ar |
|---|---|---|---|
| `layout.footerNavigation` | Footer | ניווט בתחתית העמוד | تذييل الصفحة |
| `layout.footer.shop` | Shop | קניות | تسوّق |
| `layout.footer.allCategories` | All categories | כל הקטגוריות | جميع الفئات |
| `layout.footer.account` | My account | החשבון שלי | حسابي |

Reused existing keys: `brand.name`, `layout.mainNavigation`, `layout.categories`, `layout.skipToContent`, `layout.copyright`, `languageSwitcher.label`, `auth:nav.signIn`, `auth:nav.myOrders`, `auth:nav.signOut`, `auth:signIn.registerLink` ("Create an account"), `cart:link.*`, `admin:layout.*`. Hebrew and Arabic copy above should get a native-speaker check before release.

---

## 1. Storefront header (`app/layouts/RootLayout.tsx`)

### 1.1 Structure and DOM order

```
<a SkipLink href="#main-content">
<header>                                   bg background; border-block-end 1px borderStrong
  <Container> (grid, see 1.2)
    1 Wordmark            <Link to="/">
    2 <nav aria-label={layout.mainNavigation}> <ul> <CategoryNavLinks variant="header"/> </ul> </nav>
    3 <div End>           display: contents below lg; a flex cell from lg
        <ul Utilities>    <AccountNav/> <li><CartLink/></li>
        <LanguageSwitcher/>
```

The DOM (and therefore Tab) order is: skip link → wordmark → departments → account item(s) → cart → language. This keeps today's order (the existing `LanguageSwitcher` test tabs skip → brand → Categories → Sign in → Cart → language; with categories loaded, the department links take the place of "Categories", so tests that tab through the header must account for the number of departments). Account and cart move out of the main `<nav>` into a plain list next to it: they are utilities, not site sections.

The header is **not sticky** in this story.

### 1.2 Layout per breakpoint

| Width | Grid | Rows |
|---|---|---|
| < 1024 (360 design) | `grid-template-columns: minmax(0, 1fr) auto; grid-template-areas: "brand utils" "nav lang";` column-gap `space.xxs`, padding-block `space.xs` | Row 1: wordmark at inline-start, account + cart at inline-end. Row 2: department scroller, language select at inline-end. |
| 768–1023 | same grid, column-gap `space.md` | Account and cart show text labels next to their icons. |
| ≥ 1024 | `grid-template-columns: minmax(0, 1fr) auto minmax(0, 1fr); grid-template-areas: ". brand end" "nav nav nav";` column-gap `space.lg`, padding-block `space.sm 0` | Row 1: wordmark **centred**, utilities + language at inline-end (`justify-self: end`, flex, gap `space.sm`). Row 2: department nav centred, with a `1px borderSubtle` rule above it (`margin-block-start: space.sm`). |
| ≥ 1280 | as ≥ 1024 | Nav gap grows to `space.xl2`. |

Container: `max-width: layout.maxWidth`, `padding-inline: layout.gutter.base` → `gutter.md` (768) → `gutter.xl` (1280).

### 1.3 Wordmark (temporary placeholder, decision D2)

- Text: `t('brand.name')`, rendered as a `<Link to="/">`. Accessible name = the store name. Add `translate="no"`.
- `fonts.display`, `fontWeights.displayMedium` (500), `text-transform: uppercase`, `letter-spacing: letterSpacing.wordmark`, `line-height: lineHeights.tight`, `text-decoration: none`, colour `text`.
- Size: `fontSizes.md` (17) by default; below 420px `fontSizes.sm` (15) with `letter-spacing: 0.05em`; from 1024 `fontSizes.xl` (28).
- The placeholder name is Latin in all three locales, so the uppercase tracking stays in Hebrew and Arabic pages (exception to the script rule, scoped to the wordmark). **If `brand.name` is ever localised to Hebrew or Arabic, the wordmark must drop case and tracking for that locale.** This whole treatment is redone when the real name/logo arrives.
- Long names: `white-space: normal; text-wrap: balance;` with `min-width: 0` on the grid cell, so a longer name wraps to two lines instead of pushing the cart off-screen. Verified width of the current name at 360: fits on one line next to two 44px icons.
- Hover: underline 1px, offset 0.2em. Focus: global ring.

### 1.4 Department navigation (`CategoryNavLinks variant="header"`)

**Data (decision D5).** Departments are the categories returned by `useCategories()` (`GET /api/v1/categories`, already active-only and sorted by the backend; the response is a flat list, so "top-level" means every returned category). Nothing is hard-coded.

| Query state | Renders |
|---|---|
| pending (first load) | the fallback: one link "Categories" (`layout.categories`) → `/categories` |
| error | the fallback (silently; the categories page shows the error with a retry) |
| success, 0 items | the fallback |
| success, 1–7 items | one `<li><NavLink to={`/categories/${slug}`}>{name}</NavLink></li>` per category, in backend order. No separate "All categories" item in the header (the footer has it). |
| language switch | previous names stay until the new language arrives (`keepAcrossLanguageSwitch`); no flash to the fallback |

No spinner or skeleton in the header: the fallback is a real, useful link, so loading is never a dead end, and it does not need to be announced.

**Item style**
- Latin: `fontSizes.xs`, `fontWeights.medium`, uppercase, `letterSpacing.nav`. Hebrew/Arabic: `fontSizes.sm`, no case, tracking 0.
- `display: inline-flex; align-items: center; min-height: 44px; text-decoration: none; line-height: lineHeights.tight;` long names wrap: `white-space: normal; max-inline-size: 12em` (< 1024) / `16em` (≥ 1024), `text-wrap: balance`, `text-align: center`.
- Hover and current page (`aria-current="page"`, set by `NavLink`): `text-decoration: underline; text-decoration-thickness: 1px; text-underline-offset: 0.5em`. Current is shape (underline) plus `aria-current`, never colour alone.
- Active (pressed): colour `primaryHover`.

**Overflow behaviour**

| Width | Behaviour |
|---|---|
| < 1024 | The list is a **single-row horizontal scroller**: `display: flex; gap: space.lg; overflow-x: auto; overscroll-behavior-x: contain; scrollbar-width: none;` (`::-webkit-scrollbar { display: none }`). Items are `flex: none`. The scroller bleeds to the container edge at inline-start (negative margin + equal padding, as on the board) and ends with `padding-inline-end: space.lg`. A 24px fade at the inline-end edge signals more items: `mask-image: linear-gradient(to right, #000 calc(100% - 24px), transparent)` in LTR and `to left` in RTL (`[dir='rtl'] &`). The fade covers only the end padding when nothing overflows. Keyboard focus scrolls the focused link into view natively; inside the scroller the focus ring is **inset** (`outline-offset: -2px`, no halo) because `overflow` would clip an outside ring. |
| ≥ 1024 | Centred row, `flex-wrap: wrap; justify-content: center; column-gap: space.xl` (`space.xl2` from 1280), `row-gap: 0`. With 7 long names the row wraps to a second centred line rather than scrolling. Normal (outside) focus ring. |

At 360 with 7 categories: row 2 shows ~2–3 items, the fade, and the language select at the end; every item is reachable by swipe and by Tab. Names longer than 12em wrap to two lines inside the 44px-plus item; the row grows to fit.

**More than 7 categories** is outside this design. If the taxonomy grows past 7 (or gets parent/child levels), the header needs a menu or mega-menu; raise it as an amendment.

**Implementation note.** Rendering the categories query in the layout means every page (and every test that renders `RootLayout`) issues `GET /categories`. Tests that do not mock `categoryApi` will see the fallback link, which keeps most existing assertions valid; tests that tab through the header need the department count taken into account.

### 1.5 Account items (`AccountNav`, auth feature)

Renders `<li>` items as today: signed out → "Sign in" (`/sign-in`); signed in → "My orders" (`/account/orders`) and a "Sign out" button.
- < 768: icon-only with the text kept as the accessible name (`VisuallyHidden`): `AccountIcon` for Sign in / My orders, `SignOutIcon` for Sign out. Each is 44×44.
- ≥ 768: icon + visible text, gap `space.xs`, `fontSizes.sm`, `fontWeights.medium`.
- Hover: text underline (≥ 768) or `color: primaryHover` (icon-only). Current page: `box-shadow: inset 0 -2px 0 currentColor` (a 2px bar at the block-end, works icon-only). Sign-out button: same look as the links; focus uses the global ring (remove its local blue 3px outline).

### 1.6 Cart link (`CartLink`, cart feature)

- `BagIcon` + label "Cart" (`VisuallyHidden` below 768) + count badge. Accessible name unchanged (`cart:link.label` / `labelWithCount`); the badge stays `aria-hidden`.
- Count badge: `display: inline-grid; place-items: center; min-inline-size: 20px; block-size: 20px; padding-inline: 5px; border-radius: radii.circle;` background `primary`, text `onPrimary`, 12px (`0.75rem`) `fontWeights.medium`, `font-variant-numeric: tabular-nums`, `line-height: 1`. Hidden when the count is 0 (unchanged logic). Grows into a pill for 2–3 digit counts; never clipped.
- States as the account items. 44×44 minimum.

### 1.7 Language switcher (`LanguageSwitcher`)

Native `<select>` (keep it: correct keyboard, screen-reader and mobile behaviour for free).
- `min-height: 44px; padding-inline: space.sm 2rem; border: 1px solid border; border-radius: radii.none; background: background; color: text; font: inherit; font-size: fontSizes.sm; appearance: none;`
- Chevron: SVG `background-image` (stroke `textMuted`), 16px, `background-position: right 10px center` in LTR and `left 10px center` in RTL (`[dir='rtl'] &`).
- Hover: `border-color: text`. Focus: global ring. The visually hidden label stays.
- Options keep `lang` and their own-language names. See fonts.md §4 for the font-loading caveat.

### 1.8 Skip link (`SkipLink`)

Visually hidden until focused, then at `inset-block-start: space.xs; inset-inline-start: space.md`, `z-index: zIndex.skipLink`, background `primary`, text `onPrimary`, `padding: space.xs space.md`, `fontWeights.medium`, square. Focus ring: halo `background`. Target `#main-content` (unchanged).

---

## 2. Footer (`RootLayout`)

Decision D6: only links to pages that exist. Every target below is a route in `src/app/router/routes.tsx`.

### 2.1 Structure

```
<footer data-surface="inverse">            bg inverseSurface; colour onInverse
  <Container>
    <nav aria-label={layout.footerNavigation}>
      <div Columns>
        <section aria-labelledby=…>  <h2>Shop</h2>
          <ul> <li>All categories → /categories</li>
               <CategoryNavLinks variant="footer"/>   (one li per category; nothing while pending/error/empty)
        <section aria-labelledby=…>  <h2>My account</h2>
          <ul> signed out: Sign in → /sign-in, Create an account → /register
               signed in:  My orders → /account/orders
               always:     Cart → /cart
    <div Bottom>  <span Wordmark/>  <small>{layout.copyright}</small>
```

The session switch uses `useCustomerSession` from `@/features/auth` (public API). The footer does **not** render a sign-out button (that stays in the header). No shipping, returns, size-guide or contact links (open policies, PROJECT.md §13).

### 2.2 Style

- Padding: `space.xl2` block-start, `space.lg` block-end (< 1024); `space.xxxl` / `space.xl` from 1024. Gutters as the header.
- Columns: `display: grid; grid-template-columns: repeat(auto-fit, minmax(10rem, 1fr)); gap: space.lg space.md;` from 1024 the columns sit at inline-start with `max-inline-size: 40rem`.
- Column heading (`h2`): sans, `fontSizes.xs`, `fontWeights.medium`, uppercase + `letterSpacing.label` in Latin (`sm`, no case, tracking 0 in Hebrew/Arabic), colour `onInverse`, `margin-block-end: space.xs`.
- Links: `fontSizes.sm`, colour `onInverseMuted` (8.58:1), no underline, `display: inline-flex; align-items: center; min-height: 44px;` long category names wrap. Hover and focus: colour `onInverse` + underline. Active: `onInverse`.
- Focus ring: inverse (`data-surface="inverse"` flips `--focus-ring` to `focusInverse` and the halo to `inverseSurface`; 17.24:1).
- Bottom row: `margin-block-start: space.xl; padding-block-start: space.md; border-block-start: 1px solid borderInverse;` flex, wrap, `justify-content: space-between`, gap `space.sm`, `fontSizes.sm`, colour `onInverseMuted`. Wordmark: same treatment as the header wordmark at `fontSizes.md`, colour `onInverse`, **not a link** (the header already links home).
- Sale/accent colours are never used on the footer (they fail on ink).

---

## 3. Admin shell (`app/layouts/AdminLayout.tsx`)

Decision D7: same tokens and fonts; an operational shell.

### 3.1 Structure

```
<SkipLink/>
<div Shell>                                  grid
  <header Side>                              bg surface
    Brand: <Link to="/admin"> Wordmark + <span Area>{admin:layout.area}</span>
    {session && <nav aria-label={admin:layout.navLabel}> <ul> Orders → /admin/orders </ul></nav>}
    <div Tools> <LanguageSwitcher/> <AdminAccount/>
  <main id="main-content" data-surface="canvas">   bg canvas (#FFF)
    <Outlet/>
```

Only real routes appear in the nav (today: Orders). Products and inventory appear when their routes exist. Signed out (`/admin/login`): no nav; brand, language and the login page only.

### 3.2 Layout per breakpoint

| Width | Layout |
|---|---|
| < 1024 | Single column. The `Side` header is a top bar: `display: flex; flex-wrap: wrap; align-items: center; gap: space.xs space.md; padding: space.sm layout.gutter.base;` `border-block-end: 1px solid borderSubtle`. Row 1: brand, then tools at inline-end (`margin-inline-start: auto`). Row 2: nav as a horizontal scroller (same rules and inset focus ring as the department scroller). |
| ≥ 1024 | `display: grid; grid-template-columns: layout.adminSidebar minmax(0, 1fr); min-height: 100vh;` `Side` is a column: `padding: space.lg space.md; gap: space.lg; position: sticky; inset-block-start: 0; block-size: 100vh; overflow-y: auto;` nav vertical; tools pushed to the block-end (`margin-block-start: auto`), stacked. |

Main: `padding: space.md` (< 768), `space.lg space.xl` (≥ 768); no max width (tables use the full area).

### 3.3 Pieces

- **Brand:** wordmark at `fontSizes.md` (header treatment), then the area label "Admin": `fontSizes.xs`, `fontWeights.medium`, colour `textMuted`, uppercase + `letterSpacing.label` in Latin only.
- **Nav items:** `min-height: 44px; padding-inline: space.sm; display: flex; align-items: center;` sans `fontSizes.md`, `fontWeights.medium`, no underline. Hover: underline. Current (`aria-current="page"`): ≥ 1024 background `surfaceMuted` (13.55:1 for text) + `border-inline-start: 2px solid borderStrong`; < 1024 `box-shadow: inset 0 -2px 0 currentColor`. Never colour alone.
- **AdminAccount:** email in `fontSizes.sm` `textMuted` (with the existing hidden "Signed in as"), sign-out as `Button variant="secondary" size="sm"` (one-line change in the admin feature).
- **Page titles** in admin pages: `PageTitle $size="compact"` (recommended follow-up in admin pages; optional for SCRUM-54).
- Focus halo in main is `canvas` white (`data-surface="canvas"`).

---

## 4. Button and ButtonLink (`shared/components/ui/Button.tsx`)

`ButtonLink` is visually identical and is for navigation only. Do not put `aria-disabled` on a `ButtonLink`; render plain text or a disabled `Button` instead.

### 4.1 Common

- `display: inline-flex; align-items: center; justify-content: center; gap: space.xs; text-align: center;`
- Height: `min-height: layout.buttonHeight` (52) for `size="md"`; `layout.buttonHeightSm` (44) for `size="sm"`.
- Padding: `padding-inline: space.lg` (`md`) / `space.md` (`sm`); `padding-block: space.xs` so labels can wrap to two lines without clipping.
- `border: 1px solid; border-radius: radii.none; font-family: fonts.body; font-weight: fontWeights.medium; line-height: lineHeights.tight; text-decoration: none; cursor: pointer;`
- Label: Latin `fontSizes.xs`, uppercase, `letterSpacing.label`. Hebrew/Arabic `fontSizes.md`, no case, tracking 0. (`tertiary` never uppercases.)
- `transition: background-color, color, border-color` at `motion.duration.fast` `motion.easing.editorial`.
- Icons: 20px, decorative; chevrons flip in RTL.
- Long labels wrap; the button never truncates. Full-width usage is decided by the page, not the component.

### 4.2 Variants and states

| Variant | Default | Hover | Active | Focus | Disabled (`disabled` or `aria-disabled="true"`) |
|---|---|---|---|---|---|
| `primary` | bg `primary`, text `onPrimary`, border `primary` (17.24:1) | bg + border `primaryHover` (11.22:1) | bg + border `primaryActive` (19.65:1) | global ring: ink 2px, 3px offset, paper halo | bg + border `disabledSurface`, text `disabledText`, `cursor: not-allowed`, no hover/active change |
| `secondary` | bg `transparent`, text `text`, border `borderStrong` | bg `surface` | bg `surfaceMuted` | global ring | same as primary disabled |
| `tertiary` *(new)* | no bg/border, `padding-inline: 0`, `min-height: 44px`, text `text`, `fontSizes.md`, underline 1px, offset 0.25em, no uppercase | underline thickness 2px | text `primaryHover` | global ring | text `disabledText`, no underline |

The old `opacity: 0.6` disabled treatment is removed (it lowered contrast unpredictably on different surfaces).

**Inverse sections** (editorial bands; not used in SCRUM-54 shared pieces): a button inside `data-surface="inverse"` uses bg `onInverse`, text `text` (17.24:1), hover bg `surfaceMuted`. Add as a variant only when a page needs it.

### 4.3 Keyboard and ARIA

Native `<button type="button">` default (unchanged). Enter/Space activate. Loading/busy states are owned by the caller (e.g. disabled + "Adding to cart…" text); if a page needs it, prefer `aria-disabled="true"` over `disabled` while busy so focus is not lost.

---

## 5. FormField family (`shared/components/ui/FormField.tsx`)

API unchanged (`FormField`, `Fieldset`, `Legend`, `Input`, `TextArea`, `FieldMessage`, `FieldHint`, `FieldControlProps`). New export: `Select`.

| Part | Spec |
|---|---|
| `Field` (wrapper) | flex column, `gap: space.xs`, `min-width: 0`. |
| `Label` | `fontSizes.md`, `fontWeights.medium`, colour `text`. Always visible; placeholders never replace labels. |
| Control (`Input`, `Select`, `TextArea`) | `width: 100%; min-height: layout.controlHeight; padding-inline: space.sm; padding-block: space.xs; border: 1px solid border; border-radius: radii.none; background: background; color: text; font: inherit;` Placeholder text `textMuted`. `TextArea`: `min-height: 6rem; resize: vertical; padding-block: space.sm`. `Select`: `appearance: none`, chevron as in the language switcher, `padding-inline-end: 2.5rem`. |
| Hover | `border-color: text`. |
| Focus | Global ring (remove the local 3px blue outline). |
| Invalid (`aria-invalid="true"`) | `border-color: danger; box-shadow: inset 0 0 0 1px danger;` (2px visual weight, no layout shift). On focus: `box-shadow: inset 0 0 0 1px danger, 0 0 0 3px var(--focus-halo)` so the halo and the invalid edge coexist. |
| Disabled | `background: surface; color: textMuted; border-color: borderSubtle; cursor: not-allowed;` (exempt from contrast; still readable). |
| `FieldHint` | `fontSizes.sm`, `textMuted`, `line-height: 1.5`. |
| `FieldMessage` (error) | `position: relative; padding-inline-start: calc(sizes.iconInline + space.xxs);` `fontSizes.sm`, colour `danger` (7.08:1 on paper, 7.56:1 on canvas). Leading alert icon via an absolutely positioned `::before` in that padding (`inset-inline-start: 0; inset-block-start: sizes.inlineIconNudge;` `sizes.iconInline`, `mask-image`, `background: currentColor`). The message is **not** flex, so the text and the optional `errorAction` link wrap as one sentence (README → Implementation choices 5). Error = icon + text + `aria-invalid` on the control; never colour alone. `errorAction` links inherit `danger` and are underlined. |
| `Fieldset` | unchanged layout, `gap: space.md`. |
| `Legend` | `fontSizes.lg`, `fontWeights.medium`, `margin-block-end: space.sm`. |

Keyboard and ARIA: unchanged and correct today: `label[for]`, `aria-describedby` = hint + error, `aria-invalid` only when invalid. No live region on field errors (form-level summaries are owned by feature forms).

---

## 6. PageTitle (`shared/components/ui/PageTitle.tsx`)

- `h1`; `fonts.display`, `fontWeights.display` (400), `fontSizes.display` (32 → 56), `lineHeights.display` (1.05), `letter-spacing: letterSpacing.display` (Latin), `text-wrap: balance`, `overflow-wrap: anywhere`, colour `text`. The current `media.md` size switch is removed (the clamp handles it).
- `:lang(he)`: `letter-spacing: 0`.
- `:lang(ar)`: `letter-spacing: 0; line-height: lineHeights.displayArabic; font-size: calc(fontSizes.display * typography.arabicDisplayScale)`.
- `$size="compact"` (new, optional): `fontSizes.xl` (28), `fontWeights.displayMedium`, `lineHeights.tight` (Arabic: `displayArabic`, × 1.06). For admin pages.
- No margins (pages own spacing).

## 7. ResponsiveGrid (`shared/components/ui/ResponsiveGrid.tsx`)

API unchanged (`$columns: { base, md, lg }`). Gap: `layout.gridGap.base` (row 40 / column 16) below 1024, `layout.gridGap.lg` (row 56 / column 32) from 1024. Breakpoints unchanged (`md`, `lg`). It stays an unstyled `ul`; cards inside own their look. Recommended columns for product grids (not enforced): base 2, md 3, lg 3 (editorial) or 4 (dense lists).

## 8. StateMessage (`shared/components/StateMessage.tsx`)

API unchanged plus `tone?: 'neutral' | 'success' | 'error'` (default `neutral`).

| Part | Neutral (empty, not found) | Success *(new)* | Error (used by `ErrorState`) |
|---|---|---|---|
| Wrapper | bg `surface`, `border: 1px solid borderSubtle` | bg `successSurface`, no border | bg `dangerSurface`, no border |
| Icon (decorative, 40px, `stroke-width: 1.2`) | none | `CheckIcon`, colour `success` | `AlertIcon`, colour `danger` |
| Title | serif `fonts.display` 400, `fontSizes.xl`, `lineHeights.tight`, colour `text` (15.67 / 15.56 / 15.42:1) | same | same |
| Description | `textMuted` (6.09:1) | `textMuted` (6.04:1) | `danger` (6.33:1) |

- Layout: flex column, centred, `text-align: center`, `gap: space.sm`, `padding: space.xxl space.md` (< 768), `space.xxxl space.xl` (≥ 768). Description `max-width: 40ch`. Actions: flex, wrap, centred, `gap: space.sm`, `margin-block-start: space.xs`.
- Arabic title: `lineHeights.displayArabic`, × 1.06.
- **Empty states must offer a next action** (PROJECT.md §9), e.g. "Browse categories" as `ButtonLink`. The component does not enforce it; reviewers do.
- ARIA: `section` with `aria-labelledby` the title (unchanged); `role` stays caller-controlled. Use `role="status"` for a success message that appears after an action; `alert` is reserved for errors (`ErrorState` sets it). `titleAs` unchanged.

## 9. LoadingState and PageLoading

`LoadingState` (API unchanged, `label?`):
- `role="status"` wrapper (unchanged), flex, centred, `gap: space.sm`, `padding: space.xxl`, colour `textMuted`, `fontSizes.sm`.
- Spinner: `sizes.spinner` circle (`border-radius: 50%`), `border: sizes.spinnerBorder solid border`, `border-block-start-color: primary`, rotation `motion.duration.spin` `motion.easing.linear` infinite. `aria-hidden`. Under reduced motion the global rule (`animation-iteration-count: 1`) stops it.
- **The label becomes visible** next to the spinner (was visually hidden). Reason: under reduced motion the spinner stops, so the text is what communicates loading; it also helps everyone on slow connections.
- No skeletons in shared code in this story (pages may add them later with `placeholder` tones).

`PageLoading` (API unchanged): `LoadingState` with `state.loadingPage`, inside a wrapper with `min-block-size: 50vh` and centred content, so the footer does not jump up and back during lazy route loads.

## 10. ErrorState (`shared/components/ErrorState.tsx`)

API unchanged. Renders `StateMessage tone="error" role="alert"`. Actions: the retry is `Button variant="primary"` ("Try again") first, then any `actions` the caller passes (should be `secondary` or `tertiary`). Retry is keyboard reachable (existing test). Focus is not moved automatically; the `alert` role announces it.

## 11. RefreshErrorNotice (`shared/components/RefreshErrorNotice.tsx`)

API unchanged (`role="status"`, `common:state.refreshFailed`).
- `display: flex; gap: space.xs; align-items: flex-start; margin-block-end: space.md; padding: space.sm space.md;`
- bg `infoSurface`, colour `info` (9.37:1), `border-inline-start: borders.bar solid borderStrong`, `border-radius: radii.none`, `fontSizes.sm`.
- Leading `InfoIcon` via `::before` mask (18px, `currentColor`).
- Non-blocking: no actions, no focus change.

---

## 12. Token-only effects on other shared pieces (no spec change in SCRUM-54)

- **Price:** sale amount takes `sale` (oxblood); weight becomes 600; add `font-variant-numeric: tabular-nums` when touched.
- **ImageWithFallback:** frame and placeholder become square (`radii.md` = 0) on `surface` / `surfaceMuted`. A later page story can switch the placeholder to the `placeholder` → `placeholderDeep` gradient.
- **Feature pages:** inherit paper surfaces, square corners, no shadows, ink focus, the darker control `border`, 17px body text and the new fonts. Pages using `media.sm` keep working. Visual regressions to check: anything that relied on `radii.pill` (status badges, quantity steppers, colour swatches now square), cards that used `shadows.card` for hover, and layouts tuned to `maxWidth` 1200 (now 1440).

## 13. Acceptance checks for the implementation

1. At 360, 768, 1024, 1280 and 1440 in he/ar/en: no horizontal page scroll; header with 0, 1, 5 and 7 categories (including a 40-character name) shows no clipped or overlapping text; the department scroller scrolls and Tab reaches every item.
2. Tab order: skip link → wordmark → departments → account → cart → language → main content.
3. Every focus ring visible on paper, surface, canvas, the error/success/info panels and the footer.
4. `prefers-reduced-motion: reduce`: no spinner rotation, loading label visible, no image zoom.
5. 200% zoom and WCAG text-spacing overrides: header wraps without overlap; buttons grow, not clip.
6. Existing unit tests pass (update only selectors or tab counts that the new header legitimately changes, and say so in the report).
