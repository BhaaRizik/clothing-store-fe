import { useTranslation } from 'react-i18next'
import styled from 'styled-components'
import { PageTitle } from '@/shared/components/ui/PageTitle'
import { useAdminProfile } from '../hooks/useAdminProfile'

const SignedInAs = styled.p`
  margin-top: ${({ theme }) => theme.space.sm};
  color: ${({ theme }) => theme.colors.textMuted};
  overflow-wrap: anywhere;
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
    </>
  )
}
