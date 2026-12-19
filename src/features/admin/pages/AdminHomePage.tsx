import { useTranslation } from 'react-i18next'
import styled from 'styled-components'
import { ButtonLink } from '@/shared/components/ui/Button'
import { PageTitle } from '@/shared/components/ui/PageTitle'
import { useAdminProfile } from '../hooks/useAdminProfile'

const SignedInAs = styled.p`
  margin-top: ${({ theme }) => theme.space.sm};
  color: ${({ theme }) => theme.colors.textMuted};
  overflow-wrap: anywhere;
`

const Section = styled.section`
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: ${({ theme }) => theme.space.sm};
  margin-top: ${({ theme }) => theme.space.xl};
  padding: ${({ theme }) => theme.space.lg};
  border-radius: ${({ theme }) => theme.radii.lg};
  background: ${({ theme }) => theme.colors.surface};
`

const SectionTitle = styled.h2`
  font-size: ${({ theme }) => theme.fontSizes.lg};
`

export function AdminHomePage() {
  const { t } = useTranslation('admin')
  const { t: tCommon } = useTranslation('common')
  const profile = useAdminProfile()

  return (
    <>
      <title>{tCommon('meta.pageTitle', { page: t('home.pageTitle') })}</title>
      <PageTitle>{t('home.title')}</PageTitle>
      {profile && <SignedInAs>{t('home.signedInAs', { email: profile.email })}</SignedInAs>}
      <Section aria-labelledby="admin-home-orders">
        <SectionTitle id="admin-home-orders">{t('layout.orders')}</SectionTitle>
        <p>{t('home.ordersDescription')}</p>
        <ButtonLink to="/admin/orders">{t('home.ordersLink')}</ButtonLink>
      </Section>
      <Section aria-labelledby="admin-home-categories">
        <SectionTitle id="admin-home-categories">{t('layout.categories')}</SectionTitle>
        <p>{t('home.categoriesDescription')}</p>
        <ButtonLink to="/admin/categories">{t('home.categoriesLink')}</ButtonLink>
      </Section>
      <Section aria-labelledby="admin-home-products">
        <SectionTitle id="admin-home-products">{t('layout.products')}</SectionTitle>
        <p>{t('home.productsDescription')}</p>
        <ButtonLink to="/admin/products">{t('home.productsLink')}</ButtonLink>
      </Section>
    </>
  )
}
