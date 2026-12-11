import { describe, expect, it } from 'vitest'
import { accountOrdersPagePath, parsePage } from './accountPaths'

describe('parsePage', () => {
  it.each([
    [null, 1],
    ['', 1],
    ['abc', 1],
    ['-1', 1],
    ['0', 1],
    ['1.5', 1],
    ['1e3', 1],
    [' 2', 1],
    ['1', 1],
    ['3', 3],
    ['10001', 10001],
    ['20000', 10001],
    ['99999999999999999999', 10001],
  ])('reads %s as page %i (index at most 10000)', (value, page) => {
    expect(parsePage(value)).toBe(page)
  })
})

describe('accountOrdersPagePath', () => {
  it('leaves out page 1', () => {
    expect(accountOrdersPagePath(1)).toBe('/account/orders')
    expect(accountOrdersPagePath(4)).toBe('/account/orders?page=4')
  })
})
