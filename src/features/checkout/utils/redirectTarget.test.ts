import { describe, expect, it } from 'vitest'
import { redirectTarget } from './redirectTarget'

const ORIGIN = 'https://shop.example'

describe('redirectTarget', () => {
  it.each([
    ['/checkout/mock-payment/abc', '/checkout/mock-payment/abc'],
    ['https://shop.example/checkout/result/p-1?x=1', '/checkout/result/p-1?x=1'],
  ])('navigates in the app for same-origin %s', (url, path) => {
    expect(redirectTarget(url, ORIGIN)).toEqual({ kind: 'internal', path })
  })

  it('loads external provider pages', () => {
    expect(redirectTarget('https://pay.provider.example/session/1', ORIGIN)).toEqual({
      kind: 'external',
      href: 'https://pay.provider.example/session/1',
    })
  })

  it.each(['javascript:alert(1)', 'data:text/html,hi', 'http://[bad'])('refuses %s', (url) => {
    expect(redirectTarget(url, ORIGIN)).toEqual({ kind: 'invalid' })
  })
})
