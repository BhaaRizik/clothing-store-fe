import { useId } from 'react'
import { useTranslation } from 'react-i18next'
import { useLocation, useNavigate } from 'react-router'
import { PageTitle } from '@/shared/components/ui/PageTitle'
import { ProductForm } from '../components/ProductForm'
import { Muted, Page, Panel, PanelTitle, TextLink } from '../components/styles'
import { ADMIN_PRODUCTS_PATH, adminProductPath, listSearchFromState, type ProductLinkState } from '../utils/productListSearch'

/** A new product. It is created inactive; variants and activation follow on its own page, which opens next. */
export function AdminProductCreatePage() {
  const { t } = useTranslation('adminCatalog')
  const { t: tCommon } = useTranslation('common')
  const navigate = useNavigate()
  const { state } = useLocation()
  const listSearch = listSearchFromState(state)
  const titleId = useId()

  return (
    <>
      <title>{tCommon('meta.pageTitle', { page: t('productCreate.pageTitle') })}</title>
      <Page>
        <p>
          <TextLink to={`${ADMIN_PRODUCTS_PATH}${listSearch}`}>{t('productPage.backToList')}</TextLink>
        </p>
        <PageTitle>{t('productCreate.title')}</PageTitle>
        <Muted>{t('productCreate.intro')}</Muted>
        <Panel aria-labelledby={titleId}>
          <PanelTitle id={titleId}>{t('productPage.detailsTitle')}</PanelTitle>
          <ProductForm
            onCreated={(id) =>
              void navigate(adminProductPath(id), { state: { created: true, listSearch } satisfies ProductLinkState })
            }
          />
        </Panel>
      </Page>
    </>
  )
}
