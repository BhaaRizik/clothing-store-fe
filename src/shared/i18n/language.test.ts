import { afterEach, describe, expect, it, vi } from 'vitest'
import {
  applyDocumentLanguage,
  detectLanguage,
  directionOf,
  LANGUAGE_STORAGE_KEY,
  matchBrowserLanguage,
  readStoredLanguage,
  storeLanguage,
  toLanguage,
} from './language'

afterEach(() => {
  vi.restoreAllMocks()
})

describe('language detection', () => {
  it('lets an explicit stored choice win over the browser languages', () => {
    expect(detectLanguage({ stored: 'en', browser: ['ar-EG', 'he-IL'] })).toBe('en')
  })

  it('uses the first supported browser language', () => {
    expect(detectLanguage({ stored: null, browser: ['fr-FR', 'ar-EG', 'en-US'] })).toBe('ar')
    expect(detectLanguage({ stored: null, browser: ['en-GB', 'he'] })).toBe('en')
    expect(matchBrowserLanguage(['iw-IL'])).toBe('he')
  })

  it('defaults to Hebrew without a stored choice or a supported browser language', () => {
    expect(detectLanguage({ stored: null, browser: ['fr-FR', 'de'] })).toBe('he')
    expect(detectLanguage({ stored: null, browser: [] })).toBe('he')
  })

  it('reads the stored choice and the browser languages by default', () => {
    vi.spyOn(navigator, 'languages', 'get').mockReturnValue(['ar-IL'])
    expect(detectLanguage()).toBe('ar')
    storeLanguage('en')
    expect(detectLanguage()).toBe('en')
  })

  it.each([
    ['he-IL', 'he'],
    ['AR', 'ar'],
    ['en_US', 'en'],
    ['fr', null],
    ['', null],
    [undefined, null],
  ])('maps the tag %j to %j', (tag, language) => {
    expect(toLanguage(tag)).toBe(language)
  })
})

describe('language persistence', () => {
  it('stores and reads the explicit choice', () => {
    storeLanguage('ar')
    expect(localStorage.getItem(LANGUAGE_STORAGE_KEY)).toBe('ar')
    expect(readStoredLanguage()).toBe('ar')
  })

  it('ignores an unsupported stored value', () => {
    localStorage.setItem(LANGUAGE_STORAGE_KEY, 'fr')
    expect(readStoredLanguage()).toBeNull()
  })

  it('survives a storage that throws', () => {
    vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
      throw new DOMException('blocked', 'SecurityError')
    })
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new DOMException('full', 'QuotaExceededError')
    })
    expect(() => storeLanguage('en')).not.toThrow()
    expect(readStoredLanguage()).toBeNull()
    expect(detectLanguage({ stored: readStoredLanguage(), browser: ['fr'] })).toBe('he')
  })
})

describe('document direction', () => {
  it.each([
    ['he', 'rtl'],
    ['ar', 'rtl'],
    ['en', 'ltr'],
  ] as const)('sets lang=%s and dir=%s on <html>', (language, dir) => {
    const root = document.createElement('html')
    applyDocumentLanguage(language, root)
    expect(root).toHaveAttribute('lang', language)
    expect(root).toHaveAttribute('dir', dir)
    expect(directionOf(language)).toBe(dir)
  })
})
