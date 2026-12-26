import { useTranslation } from 'react-i18next'
import { Link, useParams } from 'react-router'
import styled from 'styled-components'
import { useCategory } from '@/features/categories'
import { isUnknownResourceError } from '@/shared/api/apiError'
import { ErrorState } from '@/shared/components/ErrorState'
import { LoadingState } from '@/shared/components/LoadingState'
import { RefreshErrorNotice } from '@/shared/components/RefreshErrorNotice'
import { StateMessage } from '@/shared/components/StateMessage'
import { ButtonLink } from '@/shared/components/ui/Button'
import { PageTitle } from '@/shared/components/ui/PageTitle'
import { ProductDiscovery } from '../components/ProductDiscovery'

const Header = styled.header`
  display: flex;
  flex-direction: column;
  gap: ${({ theme }) => theme.space.xs};
  margin-bottom: ${({ theme }) => theme.space.xl};
`

const BackLink = styled(Link)`
  align-self: flex-start;
  font-size: ${({ theme }) => theme.fontSizes.sm};
  color: ${({ theme }) => theme.colors.textMuted};
`

const Description = styled.p`
  max-width: 60ch;
  overflow-wrap: anywhere;
  color: ${({ theme }) => theme.colors.textMuted};
`

type CategoryNotFoundProps = {
  /** 'h1' when it replaces the whole page; 'h2' when shown below the category header. */
  titleAs: 'h1' | 'h2'
}

function CategoryNotFound({ titleAs }: CategoryNotFoundProps) {
  const { t } = useTranslation('catalog')
  const { t: tCommon } = useTranslation('common')
  return (
    <>
      <title>{tCommon('meta.pageTitle', { page: t('notFound.pageTitle') })}</title>
      <StateMessage
        titleAs={titleAs}
        title={t('notFound.title')}
        description={t('notFound.description')}
        actions={<ButtonLink to="/categories">{t('notFound.browseAll')}</ButtonLink>}
      />
    </>
  )
}

function EmptyCategory() {
  const { t } = useTranslation('catalog')
  return (
    <StateMessage
      role="status"
      title={t('products.emptyTitle')}
      description={t('products.emptyDescription')}
      actions={<ButtonLink to="/categories">{t('products.browseOther')}</ButtonLink>}
    />
  )
}

export function CategoryProductsPage() {
  const { slug = '' } = useParams()
  const { t } = useTranslation('catalog')
  const { t: tCommon } = useTranslation('common')
  const category = useCategory(slug)

  // Not-found / error only when nothing was loaded; a failed background refetch keeps the content.
  if (!category.data) {
    if (isUnknownResourceError(category.error)) return <CategoryNotFound titleAs="h1" />
    if (category.isError) {
      return (
        <ErrorState
          titleAs="h1"
          title={t('categoryError')}
          error={category.error}
          onRetry={() => void category.refetch()}
        />
      )
    }
    return <LoadingState label={t('loadingCategory')} />
  }

  return (
    <>
      <title>{tCommon('meta.pageTitle', { page: category.data.name })}</title>
      <Header>
        <BackLink to="/categories">{t('backToCategories')}</BackLink>
        <PageTitle>
          <bdi>{category.data.name}</bdi>
        </PageTitle>
        {category.data.description && <Description dir="auto">{category.data.description}</Description>}
      </Header>
      {category.isRefetchError && <RefreshErrorNotice />}
      <ProductDiscovery
        scope="category"
        fixedCategory={category.data.slug}
        // The category can disappear between the two requests; the page header already has the h1.
        unknownCategoryState={<CategoryNotFound titleAs="h2" />}
        unfilteredEmptyState={<EmptyCategory />}
      />
    </>
  )
}
