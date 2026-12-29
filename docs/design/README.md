# Design system: approval record

> **Status: APPROVED**
> **Direction:** 02 Gallery Editorial, as presented (no modifications requested)
> **Date:** 2026-12-29
> **Approved by:** the store owner (creative director)
> **Jira:** SCRUM-54 (Phase B, step 1: documentation. Implementation in `src/` follows from these files.)

This folder is the source of truth for the storefront and admin visual design. Code (`src/shared/theme/`, shared components, layouts) must match it. When the code and these docs disagree, fix one of them in the same change.

## Index

| File | Contents |
|---|---|
| [README.md](README.md) | This file: approval record, decisions, principles, pending items, risks |
| [tokens.md](tokens.md) | Every token: colour (with measured contrast), typography, spacing, radii, rules, shadows, breakpoints, layout, motion, focus, z-index, and the proposed `theme.ts` shape |
| [components.md](components.md) | Specs for the shared pieces restyled in SCRUM-54: storefront header, footer, admin shell, Button/ButtonLink, FormField, PageTitle, ResponsiveGrid, StateMessage, LoadingState/PageLoading, ErrorState, RefreshErrorNotice |
| [fonts.md](fonts.md) | The 11 self-hosted woff2 files, sources, licences, `@font-face` plan and size budget |
| [directions/](directions/README.md) | Phase A history: the three boards (01, 02, 03), the comparison and the original recommendation |

## Decisions (2026-12-29, store owner)

| # | Decision | Consequence in the system |
|---|---|---|
| D1 | **Direction 02 Gallery Editorial** is approved as presented. | Warm paper surfaces, ink text and actions, oxblood used sparingly, square edges, hairline rules, no shadows, classic serif display with humanist sans text, slow editorial motion. |
| D2 | **Logo:** none yet. Use a typographic placeholder wordmark of the i18n `brand.name` string. **Temporary.** | Wordmark = `brand.name` set in the display serif, uppercase, tracked (see components.md → Wordmark). No logo mark is invented. Replace when the logo arrives. |
| D3 | **Fonts:** the direction's own families, **self-hosted woff2 in the repo**, no CDN, no system font as primary. | Frank Ruhl Libre 400/500 + Markazi Text 500 (display); Assistant 400/600 + Noto Sans Arabic 400/600 (text). System stacks are fallbacks only. See fonts.md. |
| D4 | **Breakpoints:** xs 360 / md 768 / lg 1024 / xl 1280 / xxl 1440. Keep `sm` 480 as a **legacy** token. | Six feature files use `media.sm`; pages are not redesigned in this story. New shared work must not use `sm`. |
| D5 | **Header lists the departments directly**, but departments are **not hard-coded**: they come from `GET /api/v1/categories` via the existing `useCategories` hook. The existing "Categories" link is the fallback while loading, on error and when the list is empty. | The nav must work for 0–7 items and long names, at 360px too. See components.md → Department navigation. The category taxonomy itself stays an open decision (PROJECT.md §13). |
| D6 | **Footer** links only to pages that exist. No shipping, returns, size-guide or contact links. | Footer links: all categories, each category (same query), sign in / create account or my orders (by session), cart. All are real routes in `src/app/router/routes.tsx`. |
| D7 | **Admin shares the storefront look** (same tokens and fonts) in an admin-appropriate shell. | Sidebar shell on paper, white work area for dense tables, same buttons, fields and states. See components.md → Admin shell. |
| D8 | **Keep existing token names** in `src/shared/theme/theme.ts` so feature pages compile. Values may change; tokens may be added. | Every existing key is mapped explicitly in tokens.md → "Mapping from the current theme". |

### Adjustments made while documenting (within the approved direction)

These are small, accessibility-driven refinements of approved values, not new design choices. The owner can reverse any of them.

1. **Control border `#857D72` → `#80786D`.** The board's value measured 2.99:1 on `surfaceMuted` (#E4DCD0), just under the 3:1 non-text minimum, and existing feature pages put controls on that surface. `#80786D` passes on every surface (3.20–4.35:1) and is visually indistinguishable.
2. **`border` now means "control border"** (3:1). A new `borderSubtle` (#DDD5C9) holds the decorative hairline. Existing feature pages use `colors.border` for inputs, size chips, quantity steppers and option cards, so the accessible value must sit on the existing name. Their decorative dividers will look slightly darker until those pages are redesigned.
3. **Radius 0 everywhere**, including the legacy `radii.pill` key (now `0`). A new `radii.circle` is the single exception, used only for the cart count badge, the spinner and colour dots, which are circles on the approved board.
4. **Font files are static instances**, not the variable files Google Fonts serves. Measured total is 185.7 KB for all 11 files, against 276 KB with the variable files (Noto Sans Arabic alone is 162 KB variable vs. 93 KB for two static weights).

### Implementation choices (SCRUM-54 frontend, recorded 2026-12-29)

These came up while building the spec in `src/`. They don't change the approved look.

5. **`FieldMessage` places its icon in inline-start padding.** The alert icon is absolutely positioned inside the message's inline-start padding instead of being a flex item. With flex, the error text and the optional `errorAction` link split into separate columns. Now they flow as one wrapped sentence. The look is the same: an 18px icon at inline-start, aligned to the first line, mirrored correctly in RTL.
6. **Reduced motion also sets `animation-iteration-count: 1`.** The global `prefers-reduced-motion` rule now adds `animation-iteration-count: 1 !important` to the near-zero durations. Without it, a 0.01ms infinite animation keeps looping and the spinner never stops. The visible loading label still carries the message.
7. **Component sizes and text-decoration values are tokens.** The dimensions in components.md (icons, spinner, badge, chevron, scroller fade, nav item widths, footer columns, and so on) live in `theme.sizes.*` and `theme.textDecoration.*`, alongside a few more small keys. This keeps components free of literal values. All of them are listed in tokens.md, and §12 there is a verbatim copy of `theme.ts`.

## Pending items (not decided; must not change tokens)

| Item | Status | Why it matters |
|---|---|---|
| **Positioning** (mid-market / affordable premium / value) | **Pending.** Asked 2026-12-29, not answered. Working default: **mid-market**, recorded until the owner answers. | The default affects only copy tone, promotion density and imagery choices made in the meantime, not tokens. The token set stays the same whatever the answer. If the owner picks something other than mid-market, review copy and imagery decisions made under the default. |
| **Store name and logo** | Open (PROJECT.md §13) | The wordmark treatment (case, tracking, size) will be redone for the real name or logo. Whether the name is localised in Hebrew/Arabic decides if the uppercase tracking can stay (tracking must be 0 for Hebrew/Arabic). |
| **Photography** (campaign/on-model vs. packshots) | Open | The direction depends on strong, art-directed imagery. Until it exists, image wells use the paper placeholder tone. |
| **Category taxonomy** | Open (PROJECT.md §13) | The header shows whatever the backend returns. Beyond 7 top-level categories, the nav needs a different pattern (menu); see components.md. |

## Principles

1. **The product is the page.** Surfaces stay quiet (paper, ink, hairlines) so photography and product names carry the colour. Oxblood is the only accent and appears rarely: sale prices, the index numerals on editorial lists, an occasional editorial link.
2. **Editorial voice, efficient commerce.** The serif sets the mood on titles, product names and editorial blocks. Everything you operate (buttons, fields, cart, checkout, admin tables) uses the sans at a tighter scale. The shop is never more than one click away.
3. **Square and ruled, never shadowed.** Radius 0, 1px hairlines and full ink rules give structure. Depth comes from ink inversions (footer, editorial bands), not shadows.
4. **Three scripts, one voice.** Hebrew (default, RTL), Arabic (RTL) and English (LTR) are designed together. Tracked capitals are a Latin-only detail; Hebrew and Arabic always get tracking 0, no case transform, and Arabic gets taller line heights and +6% display size.
5. **Accessible by construction.** Every text pair ≥ 4.5:1, every control boundary and focus ring ≥ 3:1 on every surface, including ink sections. Meaning is never colour-only. Touch targets ≥ 44×44px. Motion is slow but sparse and turns off under `prefers-reduced-motion`.
6. **Honest UI.** No fake links or controls, no invented content. Navigation reflects real data and real routes.

## Risks carried from Phase A

- **Photography dependency (high).** Without art-directed images the editorial layouts look empty. Mitigation: keep the commerce surfaces (listing, PDP, cart, checkout) dense enough to work with packshots; editorial blocks (hero, bands) are optional per page.
- **Font weight (medium).** Four families; Arabic pages load ≈ 159–174 KB of fonts, Hebrew pages ≈ 56–71 KB, English ≈ 52–59 KB. Mitigation: static subsets, `unicode-range`, `font-display: swap`; see fonts.md for the measured budget.
- **Mixed-script lines (medium).** Hebrew/Arabic text with Latin brand names, sizes and prices mixes up to three families in one line. Mitigation: per-script line-height and size rules in tokens.md; manual QA of product names and prices in all three languages.
- **Kids department tone (low-medium).** The editorial mood is adult. Mitigation: playful content belongs in photography and copy, not in new colours.

## Change control

- Changes to tokens or component specs need the owner's approval and a dated line in this file (or a `decisions.md`, if the log grows).
- Page work (Workflow B) reuses these tokens and components. A page that needs to deviate proposes an amendment here first.
