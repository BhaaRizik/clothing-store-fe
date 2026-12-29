# Fonts: self-hosting plan

> **Status: APPROVED** (decision D3, store owner, 2026-12-29): the direction's own families, self-hosted woff2 in the repo, no CDN at runtime, system fonts as fallback only.

## 1. Files

Eleven static woff2 files, one per family × weight × script subset. Target folder: **`src/assets/fonts/`** (Vite fingerprints and bundles them; nothing is fetched from a third party at runtime).

Source: the **Fontsource** npm packages, which repackage the Google Fonts releases as static per-subset woff2 files. Download each file **once** from the pinned package version (via jsDelivr's npm mirror or `npm pack`) and commit it. **Do not add the packages as dependencies**; the files and licences are vendored.

| # | File (save as) | Family | Weight | Style | Subset | Size (bytes) | Source URL (pinned) |
|---|---|---|---|---|---|---|---|
| 1 | `assistant-hebrew-400-normal.woff2` | Assistant | 400 | normal | hebrew | 3,700 | `https://cdn.jsdelivr.net/npm/@fontsource/assistant@6.0.0/files/assistant-hebrew-400-normal.woff2` |
| 2 | `assistant-hebrew-600-normal.woff2` | Assistant | 600 | normal | hebrew | 3,728 | `https://cdn.jsdelivr.net/npm/@fontsource/assistant@6.0.0/files/assistant-hebrew-600-normal.woff2` |
| 3 | `assistant-latin-400-normal.woff2` | Assistant | 400 | normal | latin | 11,800 | `https://cdn.jsdelivr.net/npm/@fontsource/assistant@6.0.0/files/assistant-latin-400-normal.woff2` |
| 4 | `assistant-latin-600-normal.woff2` | Assistant | 600 | normal | latin | 11,720 | `https://cdn.jsdelivr.net/npm/@fontsource/assistant@6.0.0/files/assistant-latin-600-normal.woff2` |
| 5 | `frank-ruhl-libre-hebrew-400-normal.woff2` | Frank Ruhl Libre | 400 | normal | hebrew | 6,040 | `https://cdn.jsdelivr.net/npm/@fontsource/frank-ruhl-libre@6.0.0/files/frank-ruhl-libre-hebrew-400-normal.woff2` |
| 6 | `frank-ruhl-libre-hebrew-500-normal.woff2` | Frank Ruhl Libre | 500 | normal | hebrew | 5,952 | `https://cdn.jsdelivr.net/npm/@fontsource/frank-ruhl-libre@6.0.0/files/frank-ruhl-libre-hebrew-500-normal.woff2` |
| 7 | `frank-ruhl-libre-latin-400-normal.woff2` | Frank Ruhl Libre | 400 | normal | latin | 14,976 | `https://cdn.jsdelivr.net/npm/@fontsource/frank-ruhl-libre@6.0.0/files/frank-ruhl-libre-latin-400-normal.woff2` |
| 8 | `frank-ruhl-libre-latin-500-normal.woff2` | Frank Ruhl Libre | 500 | normal | latin | 14,680 | `https://cdn.jsdelivr.net/npm/@fontsource/frank-ruhl-libre@6.0.0/files/frank-ruhl-libre-latin-500-normal.woff2` |
| 9 | `markazi-text-arabic-500-normal.woff2` | Markazi Text | 500 | normal | arabic | 22,272 | `https://cdn.jsdelivr.net/npm/@fontsource/markazi-text@6.0.1/files/markazi-text-arabic-500-normal.woff2` |
| 10 | `noto-sans-arabic-arabic-400-normal.woff2` | Noto Sans Arabic | 400 | normal | arabic | 45,480 | `https://cdn.jsdelivr.net/npm/@fontsource/noto-sans-arabic@6.0.0/files/noto-sans-arabic-arabic-400-normal.woff2` |
| 11 | `noto-sans-arabic-arabic-600-normal.woff2` | Noto Sans Arabic | 600 | normal | arabic | 49,828 | `https://cdn.jsdelivr.net/npm/@fontsource/noto-sans-arabic@6.0.0/files/noto-sans-arabic-arabic-600-normal.woff2` |
| | **Total** | | | | | **190,176 B ≈ 185.7 KB** | |

Sizes were measured by downloading each pinned URL on 2026-12-29. Upstream font versions: Assistant v24, Frank Ruhl Libre v23, Markazi Text v28, Noto Sans Arabic v33 (as reported by the Fontsource API).

Family pages (for reference and licence confirmation): fonts.google.com/specimen/Assistant, /Frank+Ruhl+Libre, /Markazi+Text, /Noto+Sans+Arabic.

**Why static files and not the Google Fonts variable files:** Google Fonts serves variable files for these families. Measured on the same day, the variable set is 276 KB (Noto Sans Arabic alone is 162 KB because it carries the full weight and width axes) against 185.7 KB for the static instances we need.

**No italics.** The direction uses no italic. None are loaded; do not use `font-style: italic` (the browser would synthesise a slant).

## 2. Licence

All four families are licensed under the **SIL Open Font License 1.1 (OFL-1.1)**, which allows bundling and self-hosting, including in commercial products, as long as the licence travels with the fonts and the fonts are not sold on their own.

Vendor the licence texts next to the files:

| Save as | Source |
|---|---|
| `src/assets/fonts/LICENSE-Assistant-OFL.txt` | `https://raw.githubusercontent.com/google/fonts/main/ofl/assistant/OFL.txt` |
| `src/assets/fonts/LICENSE-FrankRuhlLibre-OFL.txt` | `https://raw.githubusercontent.com/google/fonts/main/ofl/frankruhllibre/OFL.txt` |
| `src/assets/fonts/LICENSE-MarkaziText-OFL.txt` | `https://raw.githubusercontent.com/google/fonts/main/ofl/markazitext/OFL.txt` |
| `src/assets/fonts/LICENSE-NotoSansArabic-OFL.txt` | `https://raw.githubusercontent.com/google/fonts/main/ofl/notosansarabic/OFL.txt` |

(All four URLs returned HTTP 200 on 2026-12-29.) Add a short `src/assets/fonts/README.md` listing each file, its source URL and package version, so the provenance stays in the repo.

## 3. `@font-face` plan

Put the rules in **`src/shared/theme/fonts.css`** and import it once from `src/main.tsx` (`import '@/shared/theme/fonts.css'`). A plain CSS file lets Vite resolve and fingerprint the relative `url()`s; the same rules in a styled-components `createGlobalStyle` would need every file imported as a module.

Rules for every face:
- `font-display: swap` (text shows immediately in the fallback, then swaps).
- `font-style: normal`.
- `unicode-range` from the Google Fonts subset definitions below. These are deliberately used instead of the ranges in Fontsource's own CSS, because Fontsource's Hebrew and Arabic ranges also claim the space (`U+20`) and no-break space (`U+A0`), which would make the browser fetch the Hebrew/Arabic files on pages with no Hebrew or Arabic text.
- Only `format('woff2')`. Every supported browser reads woff2.

Ranges:

```text
LATIN  = U+0000-00FF, U+0131, U+0152-0153, U+02BB-02BC, U+02C6, U+02DA, U+02DC, U+0304, U+0308, U+0329, U+2000-206F, U+20AC, U+2122, U+2191, U+2193, U+2212, U+2215, U+FEFF, U+FFFD
HEBREW = U+0307-0308, U+0590-05FF, U+200C-2010, U+20AA, U+25CC, U+FB1D-FB4F
ARABIC = U+0600-06FF, U+0750-077F, U+0870-0891, U+0897-08E1, U+08E3-08FF, U+200C-200E, U+2010-2011, U+204F, U+2E41, U+FB50-FDFF, U+FE70-FE74, U+FE76-FEFC
```

Faces (11 rules):

| font-family | weight | file | unicode-range |
|---|---|---|---|
| `Assistant` | 400 | `assistant-latin-400-normal.woff2` | LATIN |
| `Assistant` | 400 | `assistant-hebrew-400-normal.woff2` | HEBREW |
| `Assistant` | 600 | `assistant-latin-600-normal.woff2` | LATIN |
| `Assistant` | 600 | `assistant-hebrew-600-normal.woff2` | HEBREW |
| `Frank Ruhl Libre` | 400 | `frank-ruhl-libre-latin-400-normal.woff2` | LATIN |
| `Frank Ruhl Libre` | 400 | `frank-ruhl-libre-hebrew-400-normal.woff2` | HEBREW |
| `Frank Ruhl Libre` | 500 | `frank-ruhl-libre-latin-500-normal.woff2` | LATIN |
| `Frank Ruhl Libre` | 500 | `frank-ruhl-libre-hebrew-500-normal.woff2` | HEBREW |
| `Markazi Text` | 500 | `markazi-text-arabic-500-normal.woff2` | ARABIC |
| `Noto Sans Arabic` | 400 | `noto-sans-arabic-arabic-400-normal.woff2` | ARABIC |
| `Noto Sans Arabic` | 600 | `noto-sans-arabic-arabic-600-normal.woff2` | ARABIC |

Example (one rule; the others follow the same pattern):

```css
@font-face {
  font-family: 'Assistant';
  font-style: normal;
  font-weight: 400;
  font-display: swap;
  src: url('../../assets/fonts/assistant-hebrew-400-normal.woff2') format('woff2');
  unicode-range: U+0307-0308, U+0590-05FF, U+200C-2010, U+20AA, U+25CC, U+FB1D-FB4F;
}
```

The families are combined in `theme.fonts.body` and `theme.fonts.display` (tokens.md §2.1): Latin and Hebrew characters match Assistant / Frank Ruhl Libre; Arabic characters fall through to Noto Sans Arabic / Markazi Text.

**Preloading:** none in SCRUM-54. Vite fingerprints the file names, so a static `<link rel="preload">` in `index.html` cannot point at them without a build plugin, and a wrong preload wastes bandwidth. With `swap` and small Latin/Hebrew files the cost is a brief fallback flash. Revisit if measurements show a layout shift or a late LCP text swap (candidate: preload only `assistant-hebrew-400` and `assistant-latin-400`, ≈ 15 KB).

**Fallback metrics (optional, later):** `size-adjust`/`ascent-override` fallback faces can reduce the swap shift. They need measured metrics per family and are not part of this story.

## 4. Size budget

Files are only downloaded when a page renders characters in their range at that weight. Expected transfer per first visit (all woff2, already compressed):

| Page language | Files that load | Typical | Worst case |
|---|---|---|---|
| **Hebrew** (default) | Assistant hebrew 400/600 + latin 400/600 (digits, Latin product names, brand); Frank Ruhl Libre hebrew 400/500 + latin 500 (wordmark); + latin 400 if a serif title contains Latin | ≈ 56 KB | ≈ 71 KB (all 8 Hebrew/Latin files) |
| **English** | Assistant latin 400/600 + hebrew 400/600 (the ₪ sign is in the Hebrew range); Frank Ruhl Libre latin 400/500 | ≈ 52 KB (no prices on the page) | ≈ 59 KB |
| **Arabic** | Noto Sans Arabic 400/600; Markazi Text 500; Assistant latin 400/600 (Latin digits, `ar-IL-u-nu-latn`) + hebrew (₪); Frank Ruhl Libre latin 500 (wordmark); + latin 400 if a serif title contains Latin | ≈ 159 KB | ≈ 174 KB |
| **All files** | | | **185.7 KB** |

Budget: **≤ 75 KB** fonts for a Hebrew or English page, **≤ 180 KB** for an Arabic page. The current plan is inside both. Adding a weight or an italic needs an owner decision and an update here.

**Known trade-off to verify in implementation:** the language switcher's options are labelled in their own languages (עברית / English / العربية). If the browser lays out the option text, Arabic pages are unaffected, but Hebrew/English pages could fetch Noto Sans Arabic 400 (44 KB) just for the word "العربية". Check the network panel on an English page; if it happens, it is acceptable for now (still within the budget for that one file) and can be avoided later by giving the options a system font stack.

## 5. Verification for the frontend agent

1. `document.fonts.check('16px Assistant')`, `('16px "Frank Ruhl Libre"')`, and on an Arabic page `('16px "Noto Sans Arabic"')` and `('16px "Markazi Text"')` return `true` after load.
2. The network panel shows only `/assets/*.woff2` requests from the app origin; no `fonts.googleapis.com` or `fonts.gstatic.com`.
3. An English page without prices loads no Hebrew or Arabic files; a Hebrew page loads no Arabic files (except the possible language-switcher case above).
4. `npm run build` output lists the 11 woff2 assets with the expected sizes.
