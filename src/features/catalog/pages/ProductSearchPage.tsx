import { Trans, useTranslation } from 'react-i18next'
import styled from 'styled-components'
import { StateMessage } from '@/shared/components/StateMessage'
import { Button, ButtonLink } from '@/shared/components/ui/Button'
import { PageTitle } from '@/shared/components/ui/PageTitle'
import { ProductDiscovery } from '../components/ProductDiscovery'
import { useDiscoverySearch } from '../hooks/useDiscoverySearch'

const Header = styled.header`
  margin-bottom: ${({ theme }) => theme.space.xl};
  overflow-wrap: anywhere;
`

function UnknownCategory() {
  const { t } = useTranslation('catalog')
  const { search, setSearch } = useDiscoverySearch('all')
  return (
    <StateMessage
      title={t('discovery.categoryNotFound.title')}
      description={t('discovery.categoryNotFound.description')}
      actions={<Button onClick={() => setSearch({ ...search, category: '' })}>{t('discovery.categoryNotFound.showAll')}</Button>}
    />
  )
}

function NoProducts() {
  const { t } = useTranslation('catalog')
  return (
    <StateMessage
      role="status"
      title={t('discovery.empty.allTitle')}
      description={t('discovery.empty.allDescription')}
      actions={<ButtonLink to="/categories">{t('discovery.empty.browseCategories')}</ButtonLink>}
    />
  )
}

/** `/products?q=…`: search results, or every product without `q`; category, price, size and color are filters. */
export function ProductSearchPage() {
  const { t } = useTranslation('catalog')
  const { t: tCommon } = useTranslation('common')
  const { search } = useDiscoverySearch('all')
  const { q } = search

  return (
    <>
      <title>{tCommon('meta.pageTitle', { page: q ? t('search.resultsPageTitle', { q }) : t('search.allTitle') })}</title>
      <Header>
        <PageTitle>
          {q ? <Trans t={t} i18nKey="search.resultsTitle" values={{ q }} components={{ bdi: <bdi /> }} /> : t('search.allTitle')}
        </PageTitle>
      </Header>
      <ProductDiscovery scope="all" unknownCategoryState={<UnknownCategory />} unfilteredEmptyState={<NoProducts />} />
    </>
  )
}
