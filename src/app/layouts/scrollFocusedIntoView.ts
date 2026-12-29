import type { FocusEvent } from 'react'

/**
 * `onFocus` handler of a horizontal scroller: brings the focused item fully into view. Chromium does not scroll a
 * partially visible element on focus, which would leave a long item (and its inset focus ring) clipped. The
 * scroller's `scroll-padding-inline` keeps the item clear of the edge fade. No smooth scrolling under reduced motion.
 */
export function scrollFocusedIntoView(event: FocusEvent<HTMLElement>) {
  const target = event.target
  if (target === event.currentTarget || typeof target.scrollIntoView !== 'function') return
  const reducedMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false
  target.scrollIntoView({ inline: 'nearest', block: 'nearest', behavior: reducedMotion ? 'auto' : 'smooth' })
}
