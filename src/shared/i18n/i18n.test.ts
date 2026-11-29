import { afterEach, describe, expect, it } from 'vitest'
import { i18n } from './i18n'

const ARABIC_INDIC_DIGITS = /[٠-٩۰-۹]/

afterEach(() => {
  i18n.removeResourceBundle('en', 'fallbackTest')
})

describe('i18n', () => {
  it.each([
    ['he', 'rtl'],
    ['ar', 'rtl'],
    ['en', 'ltr'],
  ] as const)('sets <html lang dir> when switching to %s', async (language, dir) => {
    await i18n.changeLanguage(language)
    expect(document.documentElement).toHaveAttribute('lang', language)
    expect(document.documentElement).toHaveAttribute('dir', dir)
  })

  it('falls back to English for a key missing in the current language', () => {
    i18n.addResourceBundle('en', 'fallbackTest', { onlyEnglish: 'English copy' })
    // A test-only namespace is not part of the typed resources, hence the untyped view of getFixedT.
    const getFixedT = i18n.getFixedT.bind(i18n) as unknown as (lng: string, ns: string) => (key: string) => string
    expect(getFixedT('he', 'fallbackTest')('onlyEnglish')).toBe('English copy')
    expect(getFixedT('ar', 'fallbackTest')('onlyEnglish')).toBe('English copy')
  })

  it('never shows the raw key for a key missing in every language', () => {
    const t = i18n.getFixedT('he', 'common')
    // Simulates a stale key at runtime; the type system rejects it at compile time.
    const missing = t('no.such.key' as 'brand.name')
    expect(missing).not.toContain('no.such.key')
    expect(missing).toBe('')
  })

  it('selects Arabic and Hebrew plural forms and formats counts with Western digits', () => {
    const ar = i18n.getFixedT('ar', 'cart')
    expect(ar('link.labelWithCount', { count: 1 })).toBe('السلة، منتج واحد')
    expect(ar('link.labelWithCount', { count: 2 })).toBe('السلة، منتجان')
    expect(ar('link.labelWithCount', { count: 3 })).toBe('السلة، 3 منتجات')
    expect(ar('link.labelWithCount', { count: 11 })).toBe('السلة، 11 منتجًا')
    expect(ar('link.labelWithCount', { count: 1200 })).toBe('السلة، 1,200 منتج')
    expect(ar('link.labelWithCount', { count: 1200 })).not.toMatch(ARABIC_INDIC_DIGITS)

    const he = i18n.getFixedT('he', 'cart')
    expect(he('link.labelWithCount', { count: 1 })).toBe('עגלה, פריט אחד')
    expect(he('link.labelWithCount', { count: 5 })).toBe('עגלה, 5 פריטים')
  })

  it('resolves the store name inside translated titles', () => {
    expect(i18n.getFixedT('he', 'common')('meta.pageTitle', { page: 'קטגוריות' })).toBe('קטגוריות | Clothing Store')
  })
})
