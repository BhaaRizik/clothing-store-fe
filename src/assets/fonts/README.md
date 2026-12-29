# Self-hosted fonts

Vendored for SCRUM-54 (Gallery Editorial design system). See `docs/design/fonts.md` for the plan, the
`@font-face` rules (`src/shared/theme/fonts.css`) and the size budget. Nothing is fetched from a third party at
runtime, and the Fontsource packages are **not** project dependencies: each file was extracted once from the
pinned package tarball (`npm pack <package>@<version>`, path `package/files/<file>`) on 2026-12-29.

| File | Family | Weight | Subset | Bytes | Package |
|---|---|---|---|---|---|
| `assistant-hebrew-400-normal.woff2` | Assistant | 400 | hebrew | 3,700 | `@fontsource/assistant@6.0.0` |
| `assistant-hebrew-600-normal.woff2` | Assistant | 600 | hebrew | 3,728 | `@fontsource/assistant@6.0.0` |
| `assistant-latin-400-normal.woff2` | Assistant | 400 | latin | 11,800 | `@fontsource/assistant@6.0.0` |
| `assistant-latin-600-normal.woff2` | Assistant | 600 | latin | 11,720 | `@fontsource/assistant@6.0.0` |
| `frank-ruhl-libre-hebrew-400-normal.woff2` | Frank Ruhl Libre | 400 | hebrew | 6,040 | `@fontsource/frank-ruhl-libre@6.0.0` |
| `frank-ruhl-libre-hebrew-500-normal.woff2` | Frank Ruhl Libre | 500 | hebrew | 5,952 | `@fontsource/frank-ruhl-libre@6.0.0` |
| `frank-ruhl-libre-latin-400-normal.woff2` | Frank Ruhl Libre | 400 | latin | 14,976 | `@fontsource/frank-ruhl-libre@6.0.0` |
| `frank-ruhl-libre-latin-500-normal.woff2` | Frank Ruhl Libre | 500 | latin | 14,680 | `@fontsource/frank-ruhl-libre@6.0.0` |
| `markazi-text-arabic-500-normal.woff2` | Markazi Text | 500 | arabic | 22,272 | `@fontsource/markazi-text@6.0.1` |
| `noto-sans-arabic-arabic-400-normal.woff2` | Noto Sans Arabic | 400 | arabic | 45,480 | `@fontsource/noto-sans-arabic@6.0.0` |
| `noto-sans-arabic-arabic-600-normal.woff2` | Noto Sans Arabic | 600 | arabic | 49,828 | `@fontsource/noto-sans-arabic@6.0.0` |
| **Total** | | | | **190,176** | |

The same files are served by jsDelivr at `https://cdn.jsdelivr.net/npm/<package>/files/<file>`.

## Licence

All four families are licensed under the SIL Open Font License 1.1. The licence texts travel with the files:

| File | Source |
|---|---|
| `LICENSE-Assistant-OFL.txt` | `https://raw.githubusercontent.com/google/fonts/main/ofl/assistant/OFL.txt` |
| `LICENSE-FrankRuhlLibre-OFL.txt` | `https://raw.githubusercontent.com/google/fonts/main/ofl/frankruhllibre/OFL.txt` |
| `LICENSE-MarkaziText-OFL.txt` | `https://raw.githubusercontent.com/google/fonts/main/ofl/markazitext/OFL.txt` |
| `LICENSE-NotoSansArabic-OFL.txt` | `https://raw.githubusercontent.com/google/fonts/main/ofl/notosansarabic/OFL.txt` |
