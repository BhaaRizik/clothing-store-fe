import { useInfiniteQuery, type InfiniteData } from '@tanstack/react-query'
import { keepAcrossLanguageSwitch } from '@/shared/i18n/localizedQuery'
import { useLanguage } from '@/shared/i18n/useLanguage'
import type { PageResponse } from '@/shared/types/page'
import { getProducts } from '../api/productApi'
import type { ProductCardResponse, ProductListParams } from '../types/product'
import { catalogKeys } from './catalogKeys'

export const PRODUCT_PAGE_SIZE = 20

/** What to list: every request parameter except the page, which "Load more" advances. */
export type ProductListingCriteria = Omit<ProductListParams, 'page' | 'size'>

export type ProductListing = {
  items: ProductCardResponse[]
  totalItems: number
}

function toListing(data: InfiniteData<PageResponse<ProductCardResponse>, number>): ProductListing {
  // De-duplicate by id: offset pages can overlap if the catalog changes between "Load more" requests.
  const byId = new Map<string, ProductCardResponse>()
  for (const page of data.pages) {
    for (const item of page.items) {
      if (!byId.has(item.id)) byId.set(item.id, item)
    }
  }
  return { items: [...byId.values()], totalItems: data.pages.at(-1)?.totalItems ?? 0 }
}

/**
 * Products matching `criteria`, loaded page by page ("Load more"). Every criterion is part of the query key, so
 * changing one starts again at the first page.
 */
export function useProductListing(criteria: ProductListingCriteria, { enabled = true }: { enabled?: boolean } = {}) {
  const { language } = useLanguage()
  const params = { ...criteria, size: PRODUCT_PAGE_SIZE }
  const queryKey = catalogKeys.infiniteList(params, language)
  return useInfiniteQuery({
    queryKey,
    queryFn: ({ pageParam, queryKey: [, , , keyParams, language] }) => getProducts({ ...keyParams, page: pageParam }, language),
    initialPageParam: 0,
    getNextPageParam: (lastPage) => (lastPage.page + 1 < lastPage.totalPages ? lastPage.page + 1 : undefined),
    select: toListing,
    placeholderData: keepAcrossLanguageSwitch(queryKey),
    enabled,
    staleTime: 60_000,
  })
}
