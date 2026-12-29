import { useId } from 'react'
import { useTranslation } from 'react-i18next'
import { NavLink, Outlet, ScrollRestoration } from 'react-router'
import styled from 'styled-components'
import { AccountNav, useCustomerSession } from '@/features/auth'
import { CartLink } from '@/features/cart'
import { CategoryNavLinks } from '@/features/categories'
import { footerLinkStyles } from '@/shared/components/layout/navLinkStyles'
import { latinCaps } from '@/shared/theme/scriptStyles'
import { media } from '@/shared/theme/theme'
import { LanguageSwitcher } from './LanguageSwitcher'
import { Container, horizontalScrollerStyles, PlainList, scrollerResetStyles } from './layoutStyles'
import { scrollFocusedIntoView } from './scrollFocusedIntoView'
import { SkipLink } from './SkipLink'
import { useFocusMainOnNavigation } from './useFocusMainOnNavigation'
import { Wordmark, WordmarkLink } from './Wordmark'

// Evaluated once at load; avoids an impure call during render.
const COPYRIGHT_YEAR = new Date().getFullYear()

const Shell = styled.div`
  display: flex;
  flex-direction: column;
  min-height: ${({ theme }) => theme.layout.viewportHeight};
`

const Header = styled.header`
  background: ${({ theme }) => theme.colors.background};
  border-block-end: ${({ theme }) => `${theme.borders.hairline} solid ${theme.colors.borderStrong}`};
`

/**
 * Below 1024: wordmark + account/cart on row 1, department scroller + language on row 2. From 1024: centred
 * wordmark with utilities at the inline-end, department row below (docs/design/components.md §1.2).
 */
const HeaderGrid = styled(Container)`
  display: grid;
  grid-template-columns: minmax(0, 1fr) auto;
  grid-template-areas:
    'brand utils'
    'nav lang';
  align-items: center;
  column-gap: ${({ theme }) => theme.space.xxs};
  padding-block: ${({ theme }) => theme.space.xs};

  ${media.md} {
    column-gap: ${({ theme }) => theme.space.md};
  }

  ${media.lg} {
    grid-template-columns: minmax(0, 1fr) auto minmax(0, 1fr);
    grid-template-areas:
      '. brand end'
      'nav nav nav';
    column-gap: ${({ theme }) => theme.space.lg};
    padding-block: ${({ theme }) => `${theme.space.sm} 0`};
  }
`

const BrandCell = styled.div`
  grid-area: brand;
  min-width: 0;

  ${media.lg} {
    text-align: center;
  }
`

const DepartmentNav = styled.nav`
  grid-area: nav;
  min-width: 0;

  ${media.lg} {
    margin-block-start: ${({ theme }) => theme.space.sm};
    border-block-start: ${({ theme }) => `${theme.borders.hairline} solid ${theme.colors.borderSubtle}`};
  }
`

/** Bleeds to the container edge at the inline-start below 1024, like the approved board. */
const DepartmentList = styled(PlainList)`
  ${horizontalScrollerStyles}
  gap: ${({ theme }) => theme.space.lg};
  margin-inline-start: ${({ theme }) => `calc(-1 * ${theme.layout.gutter.base})`};
  padding-inline-start: ${({ theme }) => theme.layout.gutter.base};

  ${media.md} {
    margin-inline-start: ${({ theme }) => `calc(-1 * ${theme.layout.gutter.md})`};
    padding-inline-start: ${({ theme }) => theme.layout.gutter.md};
  }

  ${media.lg} {
    ${scrollerResetStyles}
    flex-wrap: wrap;
    justify-content: center;
    column-gap: ${({ theme }) => theme.space.xl};
    row-gap: 0;
    margin-inline-start: 0;
    padding-inline-start: 0;
  }

  ${media.xl} {
    column-gap: ${({ theme }) => theme.space.xl2};
  }
`

/** Not a box below 1024 (its children are placed in the grid); a flex cell at the inline-end from 1024. */
const End = styled.div`
  display: contents;

  ${media.lg} {
    grid-area: end;
    justify-self: end;
    display: flex;
    align-items: center;
    gap: ${({ theme }) => theme.space.sm};
  }
`

const Utilities = styled(PlainList)`
  grid-area: utils;
  justify-self: end;
  display: flex;
  align-items: center;
  gap: ${({ theme }) => theme.space.xxs};

  ${media.md} {
    gap: ${({ theme }) => theme.space.md};
  }
`

const LanguageCell = styled.div`
  grid-area: lang;
  justify-self: end;
`

const Main = styled.main`
  flex: 1;
  padding: ${({ theme }) => `${theme.space.xl} 0 ${theme.space.xxl}`};

  &:focus {
    outline: none;
    box-shadow: none;
  }
`

const Footer = styled.footer`
  padding-block: ${({ theme }) => `${theme.space.xl2} ${theme.space.lg}`};
  background: ${({ theme }) => theme.colors.inverseSurface};
  color: ${({ theme }) => theme.colors.onInverse};

  ${media.lg} {
    padding-block: ${({ theme }) => `${theme.space.xxxl} ${theme.space.xl}`};
  }
`

const FooterColumns = styled.div`
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(${({ theme }) => theme.sizes.footerColumnMin}, 1fr));
  gap: ${({ theme }) => `${theme.space.lg} ${theme.space.md}`};

  ${media.lg} {
    max-inline-size: ${({ theme }) => theme.sizes.footerColumnsMaxInline};
  }
`

const FooterHeading = styled.h2`
  margin-block-end: ${({ theme }) => theme.space.xs};
  font-size: ${({ theme }) => theme.fontSizes.xs};
  font-weight: ${({ theme }) => theme.fontWeights.medium};
  line-height: ${({ theme }) => theme.lineHeights.tight};
  color: ${({ theme }) => theme.colors.onInverse};
  ${latinCaps(
    (theme) => theme.letterSpacing.label,
    (theme) => theme.fontSizes.sm,
  )}
`

const FooterLink = styled(NavLink)`
  ${footerLinkStyles}
`

const FooterBottom = styled.div`
  display: flex;
  flex-wrap: wrap;
  justify-content: space-between;
  align-items: baseline;
  gap: ${({ theme }) => theme.space.sm};
  margin-block-start: ${({ theme }) => theme.space.xl};
  padding-block-start: ${({ theme }) => theme.space.md};
  border-block-start: ${({ theme }) => `${theme.borders.hairline} solid ${theme.colors.borderInverse}`};
  font-size: ${({ theme }) => theme.fontSizes.sm};
  color: ${({ theme }) => theme.colors.onInverseMuted};
`

const FooterWordmark = styled(Wordmark)`
  color: ${({ theme }) => theme.colors.onInverse};
`

/** Footer links: only real routes (decision D6); account links follow the customer session. */
function FooterNavigation() {
  const { t } = useTranslation('common')
  const { t: tAuth } = useTranslation('auth')
  const { t: tCart } = useTranslation('cart')
  const session = useCustomerSession()
  const shopId = useId()
  const accountId = useId()

  return (
    <nav aria-label={t('layout.footerNavigation')}>
      <FooterColumns>
        <section aria-labelledby={shopId}>
          <FooterHeading id={shopId}>{t('layout.footer.shop')}</FooterHeading>
          <PlainList>
            <li>
              <FooterLink to="/categories" end>
                {t('layout.footer.allCategories')}
              </FooterLink>
            </li>
            <CategoryNavLinks variant="footer" />
          </PlainList>
        </section>
        <section aria-labelledby={accountId}>
          <FooterHeading id={accountId}>{t('layout.footer.account')}</FooterHeading>
          <PlainList>
            {session ? (
              <li>
                <FooterLink to="/account/orders">{tAuth('nav.myOrders')}</FooterLink>
              </li>
            ) : (
              <>
                <li>
                  <FooterLink to="/sign-in">{tAuth('nav.signIn')}</FooterLink>
                </li>
                <li>
                  <FooterLink to="/register">{tAuth('signIn.registerLink')}</FooterLink>
                </li>
              </>
            )}
            <li>
              <FooterLink to="/cart">{tCart('link.label')}</FooterLink>
            </li>
          </PlainList>
        </section>
      </FooterColumns>
    </nav>
  )
}

export function RootLayout() {
  const mainRef = useFocusMainOnNavigation()
  const { t } = useTranslation('common')

  return (
    <Shell>
      <SkipLink />
      <Header>
        <HeaderGrid>
          <BrandCell>
            <WordmarkLink to="/" />
          </BrandCell>
          <DepartmentNav aria-label={t('layout.mainNavigation')}>
            <DepartmentList onFocus={scrollFocusedIntoView}>
              <CategoryNavLinks variant="header" />
            </DepartmentList>
          </DepartmentNav>
          <End>
            <Utilities>
              <AccountNav />
              <li>
                <CartLink />
              </li>
            </Utilities>
            <LanguageCell>
              <LanguageSwitcher />
            </LanguageCell>
          </End>
        </HeaderGrid>
      </Header>
      <Main id="main-content" ref={mainRef} tabIndex={-1}>
        <Container>
          <Outlet />
        </Container>
      </Main>
      <Footer data-surface="inverse">
        <Container>
          <FooterNavigation />
          <FooterBottom>
            <FooterWordmark />
            <small>{t('layout.copyright', { year: COPYRIGHT_YEAR })}</small>
          </FooterBottom>
        </Container>
      </Footer>
      <ScrollRestoration />
    </Shell>
  )
}
