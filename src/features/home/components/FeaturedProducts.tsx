import { useTranslation } from 'react-i18next'
import styled from 'styled-components'
import { ProductCard } from '@/features/catalog'
import { ErrorState } from '@/shared/components/ErrorState'
import { LoadingState } from '@/shared/components/LoadingState'
import { RefreshErrorNotice } from '@/shared/components/RefreshErrorNotice'
import { StateMessage } from '@/shared/components/StateMessage'
import { ButtonLink } from '@/shared/components/ui/Button'
import { ResponsiveGrid } from '@/shared/components/ui/ResponsiveGrid'
import { useFeaturedProducts } from '../hooks/useFeaturedProducts'
import { HomeSection } from './HomeSection'

const Actions = styled.div`
  display: flex;
  justify-content: center;
  margin-top: ${({ theme }) => theme.space.md};
`

function FeaturedProductsContent() {
  const { t } = useTranslation('home')
  const { t: tCommon } = useTranslation('common')
  const { data: products, error, isError, isRefetchError, refetch } = useFeaturedProducts()

  if (!products) {
    if (isError) {
      return (
        <ErrorState
          titleAs="h3"
          title={t('featured.error')}
          error={error}
          onRetry={() => void refetch()}
        />
      )
    }
    return <LoadingState label={t('featured.loading')} />
  }

  if (products.length === 0) {
    return (
      <StateMessage
        role="status"
        titleAs="h3"
        title={t('featured.emptyTitle')}
        description={t('featured.emptyDescription')}
        actions={<ButtonLink to="/categories">{tCommon('actions.browseCategories')}</ButtonLink>}
      />
    )
  }

  return (
    <>
      {isRefetchError && <RefreshErrorNotice />}
      <ResponsiveGrid $columns={{ base: 2, md: 3, lg: 4 }}>
        {products.map((product) => (
          <li key={product.id}>
            <ProductCard product={product} />
          </li>
        ))}
      </ResponsiveGrid>
      <Actions>
        <ButtonLink to="/categories" variant="secondary">
          {t('featured.viewAllCategories')}
        </ButtonLink>
      </Actions>
    </>
  )
}

export function FeaturedProducts() {
  const { t } = useTranslation('home')
  return (
    <HomeSection title={t('featured.heading')}>
      <FeaturedProductsContent />
    </HomeSection>
  )
}
