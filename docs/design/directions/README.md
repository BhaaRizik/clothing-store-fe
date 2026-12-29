# SCRUM-54 — Design directions (Phase A: discovery)

> **Status: DECIDED. Direction 02 Gallery Editorial is APPROVED** (store owner, 2026-12-29, as presented, no modifications).
> Directions 01 and 03 were not chosen and are kept as history. The approved system lives in [`../README.md`](../README.md), [`../tokens.md`](../tokens.md), [`../components.md`](../components.md) and [`../fonts.md`](../fonts.md); those files, not this board, are the source of truth. Where they differ from the board (for example the control border `#857D72` → `#80786D`, the header nav fed by live categories, the footer links), they win.

| Board | Direction | Status | Screenshot (sample screen, 1280) |
|---|---|---|---|
| [01-contemporary-balance.html](01-contemporary-balance.html) | **01 Contemporary Balance** (refined-contemporary) | Not chosen | [`screenshots/01-contemporary-balance-screen-1280.png`](screenshots/01-contemporary-balance-screen-1280.png) |
| [02-gallery-editorial.html](02-gallery-editorial.html) | **02 Gallery Editorial** (editorial-luxury softened toward boutique-premium) | **APPROVED** | [`screenshots/02-gallery-editorial-screen-1280.png`](screenshots/02-gallery-editorial-screen-1280.png) |
| [03-bright-everyday.html](03-bright-everyday.html) | **03 Bright Everyday** (new hybrid: modern-commercial + playful-expressive) | Not chosen | [`screenshots/03-bright-everyday-screen-1280.png`](screenshots/03-bright-everyday-screen-1280.png) |

Each board covers: the mood statement; palette tokens with hex values and measured contrast for every pair it uses; typography (families, licence, weights, estimated woff2 size, scale, and Hebrew/Arabic/English samples); spacing, radii, elevation and motion; the focus ring; core components (buttons, button link, text field with help and error, select, loading, empty, error with retry, success, refresh-error notice); the storefront header and footer; a mini admin shell; and one sample storefront screen. The header, footer, admin and sample screen are each shown in **RTL Hebrew** and **LTR English**, and the header also in Arabic.

Screenshots: one per board, the sample storefront screen rendered at a 1280px viewport (`-screen-1280.png`, 1200px wide frame, RTL Hebrew above LTR English). The other captures (full page at 360/1280, shell crops, 360 sample screens) were removed on 2026-12-29 to keep the repository small; the HTML boards reproduce them. The kept PNGs were re-encoded as 8-bit palette PNGs (01: 266 KB, 02: 527 KB, 03: 290 KB); placeholder gradients show slight banding, flat UI colours are exact.

**Fonts in the previews** load from Google Fonts, so viewing the boards needs an internet connection. This is for preview only. The final product will self-host woff2 files in the repo (no CDN).

---

## 1. Discovery findings

### Project facts (from PROJECT.md, the code and the owner brief)
- A single-store fashion e-commerce site with five departments (Men, Women, Kids, Shoes, Accessories) for the Israel market. Prices are in ILS.
- Three languages: Hebrew (the default, RTL), Arabic (RTL) and English (LTR). `<html lang dir>` switches live through `LanguageSwitcher` (a native select).
- Storefront: home, categories/catalog, product details with size/color, cart, checkout, account/orders. Admin: orders are built; products and inventory are in scope.
- PROJECT.md §9 asks for a "modern, clean fashion-retail visual language", prominent product imagery, clear size/color availability, every data screen handling loading/empty/error/success, accessible focus and contrast, and no fake controls.
- §13 lists store name, branding, logo, final design system and the category taxonomy as **open decisions**.

### Current UI (inspected)
- `src/shared/theme/theme.ts` has a neutral placeholder baseline: white and `#f6f5f3` surfaces, `#1b1a1f` text, pill buttons, a blue focus ring (`#1f5fd1`), `system-ui` fonts, breakpoints 480/768/1024/1280 and a max width of 1200px. Its own comment calls it a baseline because branding is undecided.
- Shared components already exist and are token-driven: `Button`/`ButtonLink` (primary/secondary), `FormField` (label, hint, error with `aria-describedby`), `StateMessage`, `ErrorState` (retry), `LoadingState` (spinner), `RefreshErrorNotice`, `Price`, `ImageWithFallback` and `ResponsiveGrid`. The layouts already use logical properties (`inset-inline-start`, `border-inline-start`), so a new token set can be applied without restructuring.
- The header has a text wordmark, a single "Categories" link, account, cart (with a pluralised accessible label) and the language select. The footer is a single copyright line. The admin layout has the store name, an "Admin" label, nav, language and account.
- Brand string: `brand.name` = **"Clothing Store"** in all three locales. It is not translated, so it appears inside `<bdi>` in RTL.
- Assets: only `public/favicon.svg`. There is **no logo, no brand colors, no font files and no photography**.

### Constraints that shaped the options
- **No logo yet.** Every board uses a typographic placeholder wordmark of "Clothing Store", clearly marked temporary. No logo mark was invented.
- **Fonts must suit the design and cover Latin, Hebrew and Arabic** under open licences, and will be self-hosted later. Arabic glyph sets are the largest part of every font budget.
- **RTL first.** Tracked uppercase labels only work for Latin. Hebrew has no case, and letter-spacing breaks Arabic joining, so every board resets tracking for `:lang(he)` and `:lang(ar)`. Arabic also gets a taller line height (1.7 to 1.8 for body text, 1.35 to 1.4 for display).
- **No photography budget is known.** All boards use CSS placeholder imagery. How much each direction depends on photography is a key difference between them.
- **Breakpoints:** 360 / 768 / 1024 / 1280 / 1440. The current theme's 480 breakpoint would be replaced by these. *(Decision 2026-12-29: the `sm` 480 token is kept as a legacy breakpoint because six feature pages use it.)*

### Knowledge used
- Global: `~/.claude/design-knowledge/README.md`, `design-directions/README.md` and its matrix, the `refined-contemporary`, `modern-commercial`, `scandinavian-minimalism`, `editorial-luxury`, `playful-expressive` and `modern-streetwear` direction files, and `clothing-store-design-research/` (README, competitive analysis, design patterns).
- No new web research was needed. The only web lookups were the Google Fonts CSS API, to confirm script coverage and measure woff2 subset sizes.

---

## 2. The three directions

### 01 Contemporary Balance
- **Mood:** polished and calmly confident. The clothes lead, and the shopping path is always visible.
- **Palette:** white `#FFFFFF`, warm stone `#F4F2EE`, ink `#18181B` (text and primary button), muted `#5B5853`. One **pine accent `#1E5A4C`** for links, current nav, cart count and focus. Brick sale red `#A3271F`, kept separate from the error red `#B42318`. The admin has a dark ink sidebar.
- **Type:** the **IBM Plex Sans / Plex Sans Hebrew / Plex Sans Arabic** superfamily (SIL OFL 1.1) in weights 400, 500 and 600. Estimated total ≈ 154 KB woff2: Hebrew page ≈ 51 KB, English ≈ 39 KB, Arabic ≈ 142 KB.
- **Shape and motion:** 4px radius, no card shadows, balanced density (2 / 3 / 4 columns), 150–400ms with a standard ease.

### 02 Gallery Editorial
- **Mood:** a printed lookbook on warm paper. Slow pacing, a classic serif voice, square edges and ink inversions.
- **Palette:** paper `#FAF7F2` and `#F1ECE4`, ink `#141414`, muted `#5C5750`. **Oxblood `#7A2A25`** used sparingly (sale price, index numbers). Danger is `#9B2C22`, always shown with an icon and text. The admin work area is white.
- **Type:** display in **Frank Ruhl Libre** (Hebrew and Latin) plus **Markazi Text** (Arabic); text in **Assistant** (Hebrew and Latin) plus **Noto Sans Arabic**. All are SIL OFL 1.1. Estimated total ≈ 214 KB: Hebrew page ≈ 90 KB, English ≈ 65 KB, Arabic ≈ 150–190 KB.
- **Shape and motion:** 0 radius, hairline rules, no shadows, low density (a 3-column grid with 64–144px section rhythm), 200–700ms editorial ease with a slow 1.03 image zoom.

### 03 Bright Everyday
- **Mood:** friendly, upbeat and fast for family shopping across five departments.
- **Palette:** white and `#F3F4F8`, navy anchor `#15172B`, muted `#555A72`. **Cobalt `#2446D8`** for actions, selection and focus. Raspberry sale `#C0174F`. Five department tints (Women `#FFE4DC`, Men `#DFEAFF`, Kids `#FFF0B8`, Shoes `#D6F3E4`, Accessories `#ECE3FF`) used as backgrounds only, never as text color.
- **Type:** **Rubik**, one variable family that covers Latin, Hebrew and Arabic (SIL OFL 1.1), in weights 400, 500 and 700. Estimated total ≈ 75 KB: Hebrew page ≈ 43 KB, English ≈ 34 KB, Arabic ≈ 66 KB.
- **Shape and motion:** pill controls, 16px cards with soft shadows, medium-high density with quick-filter chips and systematic badges, 120–300ms with a small springy cart-count bump.

### Comparison

| | 01 Contemporary Balance | 02 Gallery Editorial | 03 Bright Everyday |
|---|---|---|---|
| Energy (1–5) | 3 | 2 | 5 |
| Storytelling | 3 | 5 | 2 |
| Shopping efficiency | 4 | 3 | 5 |
| Premium signal | 4 | 5 | 2 |
| Density | 3 (medium) | 2 (low) | 4 (medium-high) |
| Photography dependency | Medium: consistent product shots | **Very high**: art-directed campaigns | Low: tints carry the brand |
| Fonts | IBM Plex superfamily | Frank Ruhl Libre + Markazi Text + Assistant + Noto Sans Arabic | Rubik |
| Font families / est. size | 3 (one design) / ≈ 154 KB | 4 / ≈ 214 KB | 1 / ≈ 75 KB |
| Mixed-script risk | Low (designed together) | Medium (per-script pairing) | Low (one family) |
| Radius / shadow | 4px / none | 0 / none | pill + 16px / soft |
| Kids department fit | Good | Weakest (adult, editorial) | Strongest |
| Admin fit | Strong (dark ink sidebar) | Good (white work area, sans) | Strong (compact, rounded) |
| Promotion flexibility | Medium | Low | High |
| Main risk | Looking generic | Empty without photography; heaviest fonts | Discount-store perception |
| Contrast (lowest required pair) | text 5.68, UI 3.66 | text 6.09, UI 3.80 | text 4.76, UI 3.41 |

### Contrast summary
All pairs are measured with the WCAG 2.x relative-luminance formula from the token hex values. Each board lists its own pairs with ratios.
- **01:** 25 required pairs, all pass. Lowest text pair is 5.68:1 (success text on its tint); lowest UI pair is 3.66:1 (input border).
- **02:** 23 required pairs, all pass. Lowest text pair is 6.09:1 (caption on deep paper); lowest UI pair is 3.80:1 (input border on paper).
- **03:** 26 required pairs, all pass. Lowest text pair is 4.76:1 (success text on its tint); lowest UI pair is 3.41:1 (input border).
- Disabled button labels are exempt from the contrast requirement, but each board shows them for reference (3.99–4.44:1).
- No board conveys meaning through color alone: sale prices have text and a strikethrough, errors have an icon and an "Error:" prefix, and statuses are written out.

---

## 3. Recommendation: 01 Contemporary Balance (not followed)

> **Outcome (2026-12-29):** the owner chose **02 Gallery Editorial**. The recommendation below is kept as history; its risks for 02 (photography dependency, font weight, mixed-script QA) are carried into `../README.md` → Risks.

The owner decides. My reasons, tied to this project:

1. **Content reality.** There is no photography and no logo yet. Direction 02 only works with art-directed campaign imagery; without it the boards look empty, and that is how the store would look too. Direction 01 needs only consistent product shots, which any catalog needs anyway.
2. **Five departments, including Kids.** A broad mid-market catalog needs both brand and utility. Direction 01's balanced density and filter-ready toolbar serve all five departments without the adult-only tone of 02 or the risk that 03 reads as a discount store.
3. **Trilingual RTL with minimal risk.** IBM Plex was designed as one superfamily across Latin, Hebrew and Arabic, so mixed strings such as product names, sizes and "₪149.90" stay aligned without per-script tuning. Direction 02 needs four families and per-script compensation.
4. **Fits the existing code.** Today's theme and components (neutral surfaces, ink primary, logical properties) are closest to 01. Phase B would mostly change token values, fonts and the radius (pill to 4px), not component structure, so the regression risk across the existing tests is lowest.
5. **One operational look for the admin.** The dark ink sidebar keeps the admin clearly separate from the shop while sharing every token.

**Trade-offs to accept:** 01 is the least memorable of the three. Its character depends on applying the pine accent, the tabular prices and the type details with discipline, and on the future logo. The Arabic font files are the heaviest part (≈103 KB for 3 weights); dropping weight 500 for Arabic would save about 34 KB.

**Possible amendments, if the owner wants them:**
- **01 + editorial moments:** use the Frank Ruhl Libre serif only for home and campaign headlines (adds ≈ 61 KB).
- **01 + department tints from 03:** adds warmth for Kids and family shopping.

---

## 4. Open questions for the owner

> **Answered 2026-12-29** (see `../README.md` → Decisions): 1 → 02; 5 → no logo yet, placeholder wordmark; 6 → header lists departments from the live categories query; 7 → the direction's four families, self-hosted; 8 → footer links only to existing pages; 9 → admin shares the storefront look. **Still open:** 2 (positioning), 3 (photography), store name and logo timing.

1. **Which direction?** 01, 02, 03, or an amendment such as "01 with editorial headlines" or "01 with department tints". Please name it explicitly.
2. **Positioning and price level:** is the store mid-market, affordable-premium or value? This is the biggest factor separating 02 from 03.
3. **Photography:** will there be professional on-model or campaign photography at launch, or packshots only? Direction 02 depends on the answer.
4. **Accent color:** are pine (01), oxblood (02) and cobalt (03) acceptable, or is there a color the brand must use or avoid?
5. **Store name and logo:** when will the real name and logo arrive? The wordmark treatment (tracking, case, weight) will be redone for them. Should the wordmark stay Latin in Hebrew and Arabic, or will there be localized versions?
6. **Header navigation:** may the header list the five departments directly (as on the boards), or should it keep a single "Categories" link until the taxonomy is final (§13)?
7. **Font budget:** is ≈ 150 KB of total font weight acceptable for direction 01 (≈ 51 KB per Hebrew page)? Should Arabic be limited to two weights?
8. **Footer content:** shipping, returns and contact pages are open policy decisions. Should the footer show only links to pages that exist (no fake links, per §9)?
9. **Admin look:** should the admin share the storefront direction (as proposed) or use a plainer neutral style?

---

## 5. How the boards were verified
- Rendered with Playwright Chromium (`@playwright/test` 1.65.1 from the repo) at **360, 768, 1024, 1280 and 1440** px.
- At every width the page has no horizontal scroll (`scrollWidth == clientWidth`), and no element extends past the viewport other than intentional inner scrollers (the department nav and the chip row).
- The wordmark is never truncated.
- The RTL frames mirror correctly: the wordmark sits at inline-start (right) and the cart at inline-end (left), card text runs RTL, and badges sit at the inline-start corner. The centred masthead in 02 is checked as centred.
- `document.fonts` reports every declared family as loaded.
- Issues found and fixed during verification:
  - Grid blow-outs at 360 (the spacing bars and the chip row).
  - A truncated wordmark at 360, fixed by moving the language select to the second header row below 1280 and tuning the wordmark size for small screens.
  - A missing nav gap in 02 on mobile.
  - A curved notice edge in 03.
- **Not done:** no automated axe audit (axe isn't installed in the repo; no dependency was added), no screen-reader pass, no 200% zoom test, and no real-device test. These are planned for Phase B, on the real components.
