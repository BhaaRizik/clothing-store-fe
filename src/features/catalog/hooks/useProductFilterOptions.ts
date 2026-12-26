import { keepPreviousData, useQuery } from '@tanstack/react-query'
import { useLanguage } from '@/shared/i18n/useLanguage'
import { getProductFilterOptions } from '../api/productApi'
import type { ProductFilterOptionsParams } from '../types/product'
import { catalogKeys } from './catalogKeys'

/**
 * Size, color and price-range options for a category and/or search. While other options load (new search or
 * language), the previous ones stay visible so the filter panel does not jump.
 */
export function useProductFilterOptions(params: ProductFilterOptionsParams) {
  const { language } = useLanguage()
  return useQuery({
    queryKey: catalogKeys.filterOptions(params, language),
    queryFn: ({ queryKey: [, , keyParams, language] }) => getProductFilterOptions(keyParams, language),
    placeholderData: keepPreviousData,
    staleTime: 60_000,
  })
}
