import { useEffect, useId, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useLocation, useParams } from 'react-router'
import { isApiError, isNotFoundError } from '@/shared/api/apiError'
import { ErrorState } from '@/shared/components/ErrorState'
import { LoadingState } from '@/shared/components/LoadingState'
import { RefreshErrorNotice } from '@/shared/components/RefreshErrorNotice'
import { StateMessage } from '@/shared/components/StateMessage'
import { ButtonLink } from '@/shared/components/ui/Button'
import { PageTitle } from '@/shared/components/ui/PageTitle'
import { useLanguage } from '@/shared/i18n/useLanguage'
import { ProductForm } from '../components/ProductForm'
import { ProductStatusPanel } from '../components/ProductStatusPanel'
import { VariantsPanel } from '../components/VariantsPanel'
import { Code, Muted, Notice, Page, Panel, PanelTitle, TextLink } from '../components/styles'
import { useAdminCategories } from '../hooks/useAdminCategories'
import { useAdminProduct } from '../hooks/useAdminProduct'
import type { AdminProductDetails } from '../types/adminCatalog'
import { textIn } from '../utils/localized'
import { ADMIN_PRODUCTS_PATH, createdFromState, listSearchFromState } from '../utils/productListSearch'

/** No such product: 404, or the backend rejecting a malformed id (400 VALIDATION_ERROR). */
const isUnknownProduct = (error: unknown): boolean =>
  isNotFoundError(error) || (isApiError(error) && error.status === 400 && error.code === 'VALIDATION_ERROR')

function ProductEditor({ product, created }: { product: AdminProductDetails; created: boolean }) {
  const { t } = useTranslation('adminCatalog')
  const { language } = useLanguage()
  const categories = useAdminCategories()
  const detailsTitleId = useId()
  const detailsTitleRef = useRef<HTMLHeadingElement>(null)
  const [savedCount, setSavedCount] = useState(0)
  const category = categories.data?.find((item) => item.id === product.categoryId)
  // Images can be tied to any of the product's variant colors (one entry per color code).
  const imageColors = [...new Map(product.variants.map((variant) => [variant.color.code, variant.color])).values()]

  useEffect(() => {
    // The form is remounted with the saved values: keep keyboard focus in its section.
    if (savedCount > 0) detailsTitleRef.current?.focus()
  }, [savedCount])

  return (
    <>
      <div>
        <PageTitle>
          <bdi>{textIn(product.name, language) || product.slug}</bdi>
        </PageTitle>
        <Muted>
          {t('productPage.slug')} <Code dir="ltr">{product.slug}</Code>
        </Muted>
      </div>
      <div role="status">{created && <Notice>{t('productPage.created')}</Notice>}</div>
      <ProductStatusPanel product={product} categoryActive={category ? category.active : null} />
      <Panel aria-labelledby={detailsTitleId}>
        <PanelTitle id={detailsTitleId} ref={detailsTitleRef} tabIndex={-1}>
          {t('productPage.detailsTitle')}
        </PanelTitle>
        <div role="status">{savedCount > 0 && <Notice>{t('productPage.saved')}</Notice>}</div>
        <ProductForm
          key={savedCount}
          product={product}
          imageColors={imageColors}
          onSaved={() => setSavedCount((count) => count + 1)}
        />
      </Panel>
      <VariantsPanel product={product} />
    </>
  )
}

/** One product for store staff: status, details with images, and variants. */
export function AdminProductEditPage() {
  const { id = '' } = useParams()
  const { state } = useLocation()
  const { t } = useTranslation('adminCatalog')
  const { t: tCommon } = useTranslation('common')
  const { language } = useLanguage()
  const product = useAdminProduct(id)
  const listHref = `${ADMIN_PRODUCTS_PATH}${listSearchFromState(state)}`

  const content = (() => {
    if (product.isPending) return <LoadingState label={t('productPage.loading')} />
    if (product.isError && !product.data) {
      if (isUnknownProduct(product.error)) {
        return (
          <StateMessage
            titleAs="h1"
            title={t('productPage.notFoundTitle')}
            description={t('productPage.notFoundDescription')}
            actions={<ButtonLink to={listHref}>{t('productPage.backToList')}</ButtonLink>}
          />
        )
      }
      return <ErrorState titleAs="h1" title={t('productPage.error')} error={product.error} onRetry={() => void product.refetch()} />
    }
    return (
      <>
        {product.isError && <RefreshErrorNotice />}
        <ProductEditor product={product.data} created={createdFromState(state)} />
      </>
    )
  })()

  const pageName = product.data ? textIn(product.data.name, language) || product.data.slug : t('productPage.pageTitle')

  return (
    <>
      <title>{tCommon('meta.pageTitle', { page: pageName })}</title>
      <Page>
        <p>
          <TextLink to={listHref}>{t('productPage.backToList')}</TextLink>
        </p>
        {content}
      </Page>
    </>
  )
}
