import { useSearchParams } from 'react-router'
import { parseDiscoverySearch, toDiscoverySearchParams, type DiscoveryScope, type DiscoverySearch } from '../utils/discoverySearch'

/**
 * The discovery state of the current URL, and a setter that pushes a new history entry (back/forward step through
 * searches and filters) without scrolling the page back to the top.
 */
export function useDiscoverySearch(scope: DiscoveryScope) {
  const [params, setParams] = useSearchParams()
  const search = parseDiscoverySearch(params, scope)
  const setSearch = (next: DiscoverySearch) => setParams(toDiscoverySearchParams(next), { preventScrollReset: true })
  return { search, setSearch }
}
