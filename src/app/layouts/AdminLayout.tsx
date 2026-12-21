import { useTranslation } from 'react-i18next'
import { Link, NavLink, Outlet } from 'react-router'
import styled from 'styled-components'
import { AdminAccount, useAdminSession } from '@/features/admin'
import { media } from '@/shared/theme/theme'
import { LanguageSwitcher } from './LanguageSwitcher'
import { useFocusMainOnNavigation } from './useFocusMainOnNavigation'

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

const NavList = styled.ul`
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: ${({ theme }) => theme.space.md};
  list-style: none;
  margin: 0;
  padding: 0;
`

const NavItem = styled(NavLink)`
  text-decoration: none;
  font-weight: ${({ theme }) => theme.fontWeights.medium};
  padding: ${({ theme }) => `${theme.space.xs} 0`};
  border-bottom: 2px solid transparent;

  &:hover,
  &[aria-current='page'] {
    border-bottom-color: currentColor;
  }
`

const Main = styled.main`
  flex: 1;
  padding: ${({ theme }) => `${theme.space.xl} 0 ${theme.space.xxl}`};

  &:focus {
    outline: none;
  }
`

/**
 * Layout of the admin area: store name with the admin label, admin navigation (when signed in), language, and the
 * admin's account.
 */
export function AdminLayout() {
  const { t } = useTranslation('admin')
  const { t: tCommon } = useTranslation('common')
  const session = useAdminSession()
  const mainRef = useFocusMainOnNavigation()

  return (
    <Shell>
      <Header>
        <HeaderInner>
          <Brand to="/admin">
            {tCommon('brand.name')}
            <Area>{t('layout.area')}</Area>
          </Brand>
          <HeaderEnd>
            {session && (
              <nav aria-label={t('layout.navLabel')}>
                <NavList>
                  <li>
                    <NavItem to="/admin/orders">{t('layout.orders')}</NavItem>
                  </li>
                  <li>
                    <NavItem to="/admin/categories">{t('layout.categories')}</NavItem>
                  </li>
                  <li>
                    <NavItem to="/admin/products">{t('layout.products')}</NavItem>
                  </li>
                </NavList>
              </nav>
            )}
            <LanguageSwitcher />
            <AdminAccount />
          </HeaderEnd>
        </HeaderInner>
      </Header>
      <Main id="main-content" ref={mainRef} tabIndex={-1}>
        <Container>
          <Outlet />
        </Container>
      </Main>
    </Shell>
  )
}
