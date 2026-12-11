import { describe, expect, it } from 'vitest'
import { registerPath, safeCustomerRedirect, signInPath } from './authRedirect'

describe('safeCustomerRedirect', () => {
  it.each(['/checkout', '/account/orders', '/account/orders/CS-1?x=1', '/categories/women#top', '/'])('follows %s', (path) => {
    expect(safeCustomerRedirect(path)).toBe(path)
  })

  it.each([
    null,
    undefined,
    '',
    'https://evil.com',
    '//evil.com',
    '/\\evil.com',
    '/\t/evil.com',
    'javascript:alert(1)',
    'checkout',
    '/admin',
    '/admin/orders',
    '/sign-in',
    '/sign-in?redirect=%2Fcheckout',
    '/register',
    '/account/../admin',
    '/account/%2e%2e/admin',
    '/account/%zz',
  ])('falls back to My orders for %s', (value) => {
    expect(safeCustomerRedirect(value)).toBe('/account/orders')
  })
})

describe('signInPath / registerPath', () => {
  it('encodes the page to return to', () => {
    expect(signInPath('/checkout')).toBe('/sign-in?redirect=%2Fcheckout')
    expect(registerPath('/account/orders?page=2')).toBe('/register?redirect=%2Faccount%2Forders%3Fpage%3D2')
    expect(signInPath()).toBe('/sign-in')
    expect(registerPath(null)).toBe('/register')
  })
})
