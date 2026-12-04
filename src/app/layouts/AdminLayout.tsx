import { useTranslation } from 'react-i18next'
import { Link, Outlet } from 'react-router'
import styled from 'styled-components'
import { AdminAccount } from '@/features/admin'
import { media } from '@/shared/theme/theme'
import { LanguageSwitcher } from './LanguageSwitcher'

const Shell = styled.div`
  display: flex;
  flex-direction: column;
  min-height: 100vh;
`

const Container = styled.div`
  width: 100%;
  max-width: ${({ theme }) => theme.layout.maxWidth};
  margin: 0 auto;
  padding: 0 ${({ theme }) => theme.space.md};

  ${media.md} {
    padding: 0 ${({ theme }) => theme.space.xl};
  }
`

const Header = styled.header`
  border-bottom: 1px solid ${({ theme }) => theme.colors.border};
  background: ${({ theme }) => theme.colors.surface};
`

const HeaderInner = styled(Container)`
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: ${({ theme }) => `${theme.space.xs} ${theme.space.md}`};
  min-height: 64px;
  padding-block: ${({ theme }) => theme.space.xs};
`

const HeaderEnd = styled.div`
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: ${({ theme }) => theme.space.md};
`

const Brand = styled(Link)`
  display: inline-flex;
  align-items: baseline;
  gap: ${({ theme }) => theme.space.xs};
  font-size: ${({ theme }) => theme.fontSizes.lg};
  font-weight: ${({ theme }) => theme.fontWeights.bold};
  text-decoration: none;
  overflow-wrap: anywhere;
`

const Area = styled.span`
  font-size: ${({ theme }) => theme.fontSizes.sm};
  font-weight: ${({ theme }) => theme.fontWeights.medium};
  color: ${({ theme }) => theme.colors.textMuted};
`

const Main = styled.main`
  flex: 1;
  padding: ${({ theme }) => `${theme.space.xl} 0 ${theme.space.xxl}`};
`

/** Layout of the admin area: store name with the admin label, language, and (when signed in) the admin's account. */
export function AdminLayout() {
  const { t } = useTranslation('admin')
  const { t: tCommon } = useTranslation('common')

  return (
    <Shell>
      <Header>
        <HeaderInner>
          <Brand to="/admin">
            {tCommon('brand.name')}
            <Area>{t('layout.area')}</Area>
          </Brand>
          <HeaderEnd>
            <LanguageSwitcher />
            <AdminAccount />
          </HeaderEnd>
        </HeaderInner>
      </Header>
      <Main id="main-content">
        <Container>
          <Outlet />
        </Container>
      </Main>
    </Shell>
  )
}
