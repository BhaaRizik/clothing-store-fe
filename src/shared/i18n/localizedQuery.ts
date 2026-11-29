import type { QueryKey } from '@tanstack/react-query'

/**
 * Query keys of localized server content end with the content language (`[...scope, language]`), so each
 * language is cached separately: a switch fetches the new language and switching back is served from cache.
 */
const withoutLanguage = (queryKey: QueryKey): QueryKey => queryKey.slice(0, -1)

const sameContent = (a: QueryKey, b: QueryKey): boolean =>
  a.length === b.length && JSON.stringify(withoutLanguage(a)) === JSON.stringify(withoutLanguage(b))

/**
 * `placeholderData` for a localized query: while the same content loads in the newly selected language, the
 * previous language's data stays on screen (no loading flash, page state such as a selected color is kept).
 * Data of any other query (another product, category or cart) is never used as a placeholder.
 */
export const keepAcrossLanguageSwitch =
  <TQueryKey extends QueryKey>(queryKey: TQueryKey) =>
  <TData>(previousData: TData | undefined, previousQuery: { queryKey: TQueryKey } | undefined): TData | undefined =>
    previousQuery && sameContent(previousQuery.queryKey, queryKey) ? previousData : undefined
