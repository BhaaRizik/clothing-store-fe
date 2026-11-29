import { useTranslation } from 'react-i18next'
import { useParams } from 'react-router'
import { isUnknownResourceError } from '@/shared/api/apiError'
import { ErrorState } from '@/shared/components/ErrorState'
import { LoadingState } from '@/shared/components/LoadingState'
import { RefreshErrorNotice } from '@/shared/components/RefreshErrorNotice'
import { StateMessage } from '@/shared/components/StateMessage'
import { ButtonLink } from '@/shared/components/ui/Button'
import { ProductDetailsView } from '../components/ProductDetailsView'
import { useProductDetails } from '../hooks/useProductDetails'

export function ProductDetailsPage() {
  const { slug = '' } = useParams()
  const { t } = useTranslation('productDetails')
  const { t: tCommon } = useTranslation('common')
  const { data: product, error, isError, isRefetchError, refetch } = useProductDetails(slug)

  // Not-found / error only when nothing was loaded; a failed background refetch keeps the content.
  if (!product) {
    if (isUnknownResourceError(error)) {
      return (
        <>
          <title>{tCommon('meta.pageTitle', { page: t('notFound.pageTitle') })}</title>
          <StateMessage
            titleAs="h1"
            title={t('notFound.title')}
            description={t('notFound.description')}
            actions={<ButtonLink to="/categories">{tCommon('actions.browseCategories')}</ButtonLink>}
          />
        </>
      )
    }
    if (isError) {
      return (
        <ErrorState
          titleAs="h1"
          title={t('error')}
          error={error}
          onRetry={() => void refetch()}
          actions={
            <ButtonLink to="/categories" variant="secondary">
              {tCommon('actions.browseCategories')}
            </ButtonLink>
          }
        />
      )
    }
    return <LoadingState label={t('loading')} />
  }

  return (
    <>
      <title>{tCommon('meta.pageTitle', { page: product.name })}</title>
      {isRefetchError && <RefreshErrorNotice />}
      <ProductDetailsView key={product.id} product={product} />
    </>
  )
}
