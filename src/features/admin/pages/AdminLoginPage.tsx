import { useTranslation } from 'react-i18next'
import { useSearchParams } from 'react-router'
import styled from 'styled-components'
import { media } from '@/shared/theme/theme'
import { AdminLoginForm } from '../components/AdminLoginForm'

const Card = styled.section`
  width: 100%;
  max-width: 420px;
  margin: 0 auto;
  display: flex;
  flex-direction: column;
  gap: ${({ theme }) => theme.space.lg};

  ${media.sm} {
    padding: ${({ theme }) => theme.space.xl};
    border: 1px solid ${({ theme }) => theme.colors.border};
    border-radius: ${({ theme }) => theme.radii.lg};
    box-shadow: ${({ theme }) => theme.shadows.card};
  }
`

const Title = styled.h1`
  font-size: ${({ theme }) => theme.fontSizes.xxl};
  line-height: ${({ theme }) => theme.lineHeights.tight};
`

const Description = styled.p`
  margin-top: ${({ theme }) => theme.space.xs};
  color: ${({ theme }) => theme.colors.textMuted};
`

export function AdminLoginPage() {
  const { t } = useTranslation('admin')
  const { t: tCommon } = useTranslation('common')
  const [searchParams] = useSearchParams()

  return (
    <>
      <title>{tCommon('meta.pageTitle', { page: t('login.pageTitle') })}</title>
      <Card aria-labelledby="admin-login-title">
        <header>
          <Title id="admin-login-title">{t('login.title')}</Title>
          <Description>{t('login.description')}</Description>
        </header>
        <AdminLoginForm redirectTo={searchParams.get('redirectTo')} />
      </Card>
    </>
  )
}
