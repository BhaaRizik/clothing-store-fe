import { describe, expect, it } from 'vitest'
import { adminLoginPath, safeAdminRedirect } from './safeRedirect'

describe('safeAdminRedirect', () => {
  it.each(['/admin', '/admin/', '/admin/products', '/admin/orders?page=2', '/admin#top'])('follows the admin path %s', (path) => {
    expect(safeAdminRedirect(path)).toBe(path)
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
    '/cart',
    '/',
    '/administrator',
    '/admin/../cart',
    '/admin/%2e%2e/cart',
    '/admin/%zz',
    '/admin/login',
    '/admin/login?redirectTo=%2Fadmin',
    'admin',
  ])('falls back to /admin for %s', (value) => {
    expect(safeAdminRedirect(value)).toBe('/admin')
  })
})

describe('adminLoginPath', () => {
  it('encodes the page to return to', () => {
    expect(adminLoginPath('/admin')).toBe('/admin/login?redirectTo=%2Fadmin')
    expect(adminLoginPath('/admin/orders?page=2')).toBe('/admin/login?redirectTo=%2Fadmin%2Forders%3Fpage%3D2')
    expect(adminLoginPath()).toBe('/admin/login')
  })
})
