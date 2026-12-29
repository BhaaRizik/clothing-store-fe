import { screen, within } from '@testing-library/react'

/**
 * The storefront header (wordmark, departments, account, cart, language). Located from the main navigation because
 * pages render their own `<header>` elements too, which testing-library also reports as `banner`.
 */
export function siteHeader() {
  const header = screen.getByRole('navigation', { name: 'Main' }).closest('header')
  if (!header) throw new Error('The site header was not found')
  return within(header)
}

/** The page content, without the header and footer links that repeat page links (departments, cart, sign in). */
export const mainContent = () => within(screen.getByRole('main'))

/** The footer navigation. */
export const footerNav = () => within(screen.getByRole('navigation', { name: 'Footer' }))
