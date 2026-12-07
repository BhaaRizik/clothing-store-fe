import { describe, expect, it } from 'vitest'
import { i18n } from '@/shared/i18n/i18n'
import { SUPPORTED_LANGUAGES, type Language } from '@/shared/i18n/language'
import { namespaces } from './resources'

const PLURAL_SUFFIX = /_(zero|one|two|few|many|other)$/

/** Flattens nested translations to dotted keys. */
function flatten(value: unknown, prefix = ''): Record<string, string> {
  if (typeof value === 'string') return { [prefix]: value }
  if (typeof value !== 'object' || value === null) throw new Error(`Non-string translation at "${prefix}"`)
  return Object.assign({}, ...Object.entries(value).map(([key, child]) => flatten(child, prefix ? `${prefix}.${key}` : key)))
}

/** Splits flat keys into plain keys and plural base keys (identified by their `_other` form in English). */
function describeKeys(english: Record<string, string>) {
  const pluralBases = new Set(
    Object.keys(english)
      .filter((key) => key.endsWith('_other'))
      .map((key) => key.replace(PLURAL_SUFFIX, '')),
  )
  const plain = Object.keys(english).filter((key) => !pluralBases.has(key.replace(PLURAL_SUFFIX, '')))
  return { plain, pluralBases }
}

const pluralCategories = (language: Language) => new Intl.PluralRules(language).resolvedOptions().pluralCategories

/** Every key a complete translation in `language` must have, given the English source. */
function expectedKeys(english: Record<string, string>, language: Language): string[] {
  const { plain, pluralBases } = describeKeys(english)
  const plurals = [...pluralBases].flatMap((base) => pluralCategories(language).map((category) => `${base}_${category}`))
  return [...plain, ...plurals].sort()
}

const variables = (text: string) => new Set([...text.matchAll(/\{\{\s*(\w+)/g)].map((match) => match[1]))
const tags = (text: string) => [...text.matchAll(/<(\w+)>/g)].map((match) => match[1]).sort()

const cases = Object.entries(namespaces).flatMap(([namespace, translations]) =>
  SUPPORTED_LANGUAGES.map((language) => ({
    namespace,
    language,
    english: flatten(translations.en),
    translated: flatten(translations[language]),
  })),
)

describe('translation resources', () => {
  it.each(cases)('$namespace/$language has exactly the English keys and its plural forms', ({ english, translated, language }) => {
    expect(Object.keys(translated).sort()).toEqual(expectedKeys(english, language))
  })

  it.each(cases)('$namespace/$language has no empty strings', ({ translated }) => {
    for (const [key, text] of Object.entries(translated)) expect(text.trim(), key).not.toBe('')
  })

  it.each(cases)('$namespace/$language uses only the variables and markup of the English source', ({ english, translated }) => {
    for (const [key, text] of Object.entries(translated)) {
      const base = key.replace(PLURAL_SUFFIX, '')
      const sources = Object.entries(english).filter(([englishKey]) => englishKey.replace(PLURAL_SUFFIX, '') === base)
      const allowed = new Set(sources.flatMap(([, source]) => [...variables(source)]))
      // Plural forms may spell the count out ("one item"), so they may drop {{count}}; nothing may be invented.
      for (const variable of variables(text)) expect(allowed, `${key} uses {{${variable}}}`).toContain(variable)
      for (const [, source] of sources) expect(tags(text), key).toEqual(tags(source))
      if (!PLURAL_SUFFIX.test(key)) expect(variables(text), key).toEqual(variables(english[key] ?? ''))
    }
  })

  it('provides the plural forms each language needs (Arabic 6, Hebrew 3, English 2)', () => {
    const cart = (language: Language) => Object.keys(flatten(namespaces.cart[language])).filter((key) => key.startsWith('link.labelWithCount_'))
    expect(cart('ar')).toHaveLength(6)
    expect(cart('he')).toHaveLength(pluralCategories('he').length)
    expect(cart('en')).toHaveLength(2)
  })

  it('types keys from the English source, so an unknown key or namespace does not compile', () => {
    const t = i18n.getFixedT('en', 'cart')
    expect(t('link.label')).toBe('Cart')
    // @ts-expect-error -- not a key of the cart namespace
    expect(t('link.labell')).toBe('')
    // @ts-expect-error -- not a namespace
    i18n.getFixedT('en', 'wishlist')
  })
})
