/**
 * Path data of the shared line icons (24 × 24 viewBox, stroked). Shared by the React icon components and by
 * `iconMaskImage`, which draws the same icon from CSS (`::before` + `mask-image`) where feature code renders a
 * styled element directly.
 */
export const ICON_PATHS = {
  account: ['M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8Z', 'M4.5 20.5c.6-3.9 3.7-6.5 7.5-6.5s6.9 2.6 7.5 6.5'],
  bag: ['M5 8h14l-1.2 12.5H6.2L5 8Z', 'M9 10V6.5a3 3 0 0 1 6 0V10'],
  signOut: ['M10 4H5v16h5', 'M14.5 8l4 4-4 4', 'M18.5 12H9.5'],
  chevron: ['M9 6l6 6-6 6'],
  /** Select chevron (CSS only). */
  chevronDown: ['M6 9l6 6 6-6'],
  alert: ['M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18Z', 'M12 7.5v5.5', 'M12 16.5v.01'],
  check: ['M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18Z', 'M8 12.5l2.7 2.7L16 9.8'],
  info: ['M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18Z', 'M12 11v5.5', 'M12 7.5v.01'],
} as const

export type IconName = keyof typeof ICON_PATHS

/** Inline SVG document of an icon, stroked in `color` (black by default, which is what a CSS mask needs). */
export function iconSvg(name: IconName, strokeWidth: number, color = '#000'): string {
  const paths = ICON_PATHS[name].map((d) => `<path d="${d}"/>`).join('')
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="${color}" stroke-width="${strokeWidth}" stroke-linecap="round" stroke-linejoin="round">${paths}</svg>`
}

/** `url("data:image/svg+xml,…")` of an icon, for `mask-image` or `background-image`. */
export function iconDataUrl(name: IconName, strokeWidth: number, color?: string): string {
  return `url("data:image/svg+xml,${encodeURIComponent(iconSvg(name, strokeWidth, color))}")`
}
