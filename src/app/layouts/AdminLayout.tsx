import { useTranslation } from 'react-i18next'
import { Link, NavLink, Outlet } from 'react-router'
import styled from 'styled-components'
import { AdminAccount, useAdminSession } from '@/features/admin'
import { fastTransition, insetFocusRing, latinCaps } from '@/shared/theme/scriptStyles'
import { media } from '@/shared/theme/theme'
import { LanguageSwitcher } from './LanguageSwitcher'
import { horizontalScrollerStyles, PlainList, scrollerResetStyles } from './layoutStyles'
import { scrollFocusedIntoView } from './scrollFocusedIntoView'
import { SkipLink } from './SkipLink'
import { useFocusMainOnNavigation } from './useFocusMainOnNavigation'
import { Wordmark } from './Wordmark'

/** Single column below 1024 (top bar); sidebar + work area from 1024 (docs/design/components.md §3). */
const Shell = styled.div`
  display: flex;
  flex-direction: column;
  min-height: ${({ theme }) => theme.layout.viewportHeight};

  ${media.lg} {
    display: grid;
    grid-template-columns: ${({ theme }) => theme.layout.adminSidebar} minmax(0, 1fr);
  }
`

const Side = styled.header`
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: ${({ theme }) => `${theme.space.xs} ${theme.space.md}`};
  padding: ${({ theme }) => `${theme.space.sm} ${theme.layout.gutter.base}`};
  background: ${({ theme }) => theme.colors.surface};
  border-block-end: ${({ theme }) => `${theme.borders.hairline} solid ${theme.colors.borderSubtle}`};

  ${media.lg} {
    position: sticky;
    inset-block-start: 0;
    flex-direction: column;
    flex-wrap: nowrap;
    align-items: stretch;
    gap: ${({ theme }) => theme.space.lg};
    block-size: ${({ theme }) => theme.layout.viewportHeight};
    padding: ${({ theme }) => `${theme.space.lg} ${theme.space.md}`};
    overflow-y: auto;
    border-block-end: 0;
  }
`

const Brand = styled(Link)`
  display: inline-flex;
  flex-wrap: wrap;
  align-items: baseline;
  gap: ${({ theme }) => `${theme.space.xxs} ${theme.space.xs}`};
  min-width: 0;
  min-height: ${({ theme }) => theme.layout.touchTarget};
  align-content: center;
  color: ${({ theme }) => theme.colors.text};
  text-decoration: none;

  &:hover > :first-child {
    text-decoration-line: underline;
  }
`

const Area = styled.span`
  font-size: ${({ theme }) => theme.fontSizes.xs};
  font-weight: ${({ theme }) => theme.fontWeights.medium};
  color: ${({ theme }) => theme.colors.textMuted};
  ${latinCaps((theme) => theme.letterSpacing.label)}
`

const Nav = styled.nav`
  order: 1;
  flex-basis: 100%;
  min-width: 0;

  ${media.lg} {
    order: 0;
    flex-basis: auto;
  }
`

const NavList = styled(PlainList)`
  ${horizontalScrollerStyles}
  gap: ${({ theme }) => theme.space.xs};

  ${media.lg} {
    ${scrollerResetStyles}
    flex-direction: column;
    gap: ${({ theme }) => theme.space.xxs};
  }
`

const NavItem = styled(NavLink)`
  display: flex;
  align-items: center;
  min-height: ${({ theme }) => theme.layout.touchTarget};
  padding-inline: ${({ theme }) => theme.space.sm};
  font-size: ${({ theme }) => theme.fontSizes.md};
  font-weight: ${({ theme }) => theme.fontWeights.medium};
  color: ${({ theme }) => theme.colors.text};
  text-decoration: none;
  ${fastTransition('background-color', 'text-decoration-color')}
  ${insetFocusRing}

  &:hover {
    text-decoration-line: underline;
  }

  &[aria-current='page'] {
    box-shadow: inset 0 ${({ theme }) => `-${theme.borders.strong}`} 0 currentColor;
  }

  ${media.lg} {
    border-inline-start: ${({ theme }) => theme.borders.strong} solid transparent;

    &[aria-current='page'] {
      box-shadow: none;
      background: ${({ theme }) => theme.colors.surfaceMuted};
      border-inline-start-color: ${({ theme }) => theme.colors.borderStrong};
    }
  }
`

const Tools = styled.div`
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: ${({ theme }) => theme.space.sm};
  margin-inline-start: auto;

  ${media.lg} {
    flex-direction: column;
    align-items: stretch;
    margin-inline-start: 0;
    margin-block-start: auto;
  }
`

const Main = styled.main`
  min-width: 0;
  flex: 1;
  padding: ${({ theme }) => theme.space.md};
  background: ${({ theme }) => theme.colors.canvas};

  ${media.md} {
    padding: ${({ theme }) => `${theme.space.lg} ${theme.space.xl}`};
  }

  &:focus {
    outline: none;
    box-shadow: none;
  }
`

/**
 * Layout of the admin area: store name with the admin label, admin navigation (when signed in), language, and the
 * admin's account. Only real routes appear in the navigation.
 */
export function AdminLayout() {
  const { t } = useTranslation('admin')
  const session = useAdminSession()
  const mainRef = useFocusMainOnNavigation()

  return (
    <>
      <SkipLink />
      <Shell>
        <Side>
          <Brand to="/admin">
            <Wordmark />
            <Area>{t('layout.area')}</Area>
          </Brand>
          {session && (
            <Nav aria-label={t('layout.navLabel')}>
              <NavList onFocus={scrollFocusedIntoView}>
                <li>
                  <NavItem to="/admin/orders">{t('layout.orders')}</NavItem>
                </li>
              </NavList>
            </Nav>
          )}
          <Tools>
            <LanguageSwitcher />
            <AdminAccount />
          </Tools>
        </Side>
        <Main id="main-content" ref={mainRef} tabIndex={-1} data-surface="canvas">
          <Outlet />
        </Main>
      </Shell>
    </>
  )
}
