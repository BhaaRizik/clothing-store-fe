/** Where to send the browser for a URL given by the backend or a payment provider. */
export type RedirectTarget = { kind: 'internal'; path: string } | { kind: 'external'; href: string } | { kind: 'invalid' }

/**
 * Same-origin URLs (absolute or relative) become client-side navigation; other http(s) URLs (an external hosted
 * payment page) a full page load. Anything else (e.g. `javascript:`) is refused.
 */
export function redirectTarget(url: string, origin: string = window.location.origin): RedirectTarget {
  let parsed: URL
  try {
    parsed = new URL(url, origin)
  } catch {
    return { kind: 'invalid' }
  }
  if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') return { kind: 'invalid' }
  if (parsed.origin === origin) return { kind: 'internal', path: `${parsed.pathname}${parsed.search}${parsed.hash}` }
  return { kind: 'external', href: parsed.href }
}
