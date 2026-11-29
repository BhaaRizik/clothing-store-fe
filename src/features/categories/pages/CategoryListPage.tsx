import { useTranslation } from 'react-i18next'
import styled from 'styled-components'
import { ErrorState } from '@/shared/components/ErrorState'
import { LoadingState } from '@/shared/components/LoadingState'
import { RefreshErrorNotice } from '@/shared/components/RefreshErrorNotice'
import { StateMessage } from '@/shared/components/StateMessage'
import { ButtonLink } from '@/shared/components/ui/Button'
import { PageTitle } from '@/shared/components/ui/PageTitle'
import { ResponsiveGrid } from '@/shared/components/ui/ResponsiveGrid'
import { CategoryCard } from '../components/CategoryCard'
import { useCategories } from '../hooks/useCategories'

const Header = styled.header`
  display: flex;
  flex-direction: column;
  gap: ${({ theme }) => theme.space.xs};
  margin-bottom: ${({ theme }) => theme.space.xl};
`

const Intro = styled.p`
  color: ${({ theme }) => theme.colors.textMuted};
`

function CategoryListContent() {
  const { t } = useTranslation('categories')
  const { data: categories, error, isError, isRefetchError, refetch } = useCategories()

  // Error state only when nothing was loaded; a failed background refetch keeps the content.
  if (!categories) {
    if (isError) {
      return <ErrorState title={t('error')} error={error} onRetry={() => void refetch()} />
    }
    return <LoadingState label={t('loading')} />
  }

  if (categories.length === 0) {
    return (
      <StateMessage
        role="status"
        title={t('emptyTitle')}
        description={t('emptyDescription')}
        actions={<ButtonLink to="/">{t('backHome')}</ButtonLink>}
      />
    )
  }

  return (
    <>
      {isRefetchError && <RefreshErrorNotice />}
      <ResponsiveGrid $columns={{ base: 1, md: 2, lg: 3 }}>
        {categories.map((category) => (
          <li key={category.id}>
            <CategoryCard category={category} />
          </li>
        ))}
      </ResponsiveGrid>
    </>
  )
}

export function CategoryListPage() {
  const { t } = useTranslation('categories')
  const { t: tCommon } = useTranslation('common')
  return (
    <>
      <title>{tCommon('meta.pageTitle', { page: t('pageTitle') })}</title>
      <Header>
        <PageTitle>{t('title')}</PageTitle>
        <Intro>{t('intro')}</Intro>
      </Header>
      <CategoryListContent />
    </>
  )
}
