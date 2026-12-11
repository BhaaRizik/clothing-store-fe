import { useTranslation } from 'react-i18next'
import { NavLink } from 'react-router'
import styled from 'styled-components'
import { useCustomerSession } from '../hooks/customerSessionStore'
import { useCustomerDataReset } from '../hooks/useCustomerDataReset'
import { useCustomerSignOut } from '../hooks/useCustomerSignOut'
import { ACCOUNT_HOME_PATH, SIGN_IN_PATH } from '../utils/authRedirect'

const Item = styled(NavLink)`
  text-decoration: none;
  font-weight: ${({ theme }) => theme.fontWeights.medium};
  padding: ${({ theme }) => `${theme.space.xs} 0`};
  border-bottom: 2px solid transparent;

  &:hover,
  &[aria-current='page'] {
    border-bottom-color: currentColor;
  }
`

const SignOutButton = styled.button`
  padding: ${({ theme }) => `${theme.space.xs} 0`};
  border: 0;
  border-bottom: 2px solid transparent;
  background: none;
  color: inherit;
  font: inherit;
  font-weight: ${({ theme }) => theme.fontWeights.medium};
  cursor: pointer;

  &:hover {
    border-bottom-color: currentColor;
  }

  &:focus-visible {
    outline: 3px solid ${({ theme }) => theme.colors.focus};
    outline-offset: 2px;
  }
`

/** Header list items: "Sign in" when signed out; "My orders" and "Sign out" when signed in. */
export function AccountNav() {
  const { t } = useTranslation('auth')
  const session = useCustomerSession()
  const signOut = useCustomerSignOut()
  useCustomerDataReset()

  if (!session) {
    return (
      <li>
        <Item to={SIGN_IN_PATH}>{t('nav.signIn')}</Item>
      </li>
    )
  }
  return (
    <>
      <li>
        <Item to={ACCOUNT_HOME_PATH}>{t('nav.myOrders')}</Item>
      </li>
      <li>
        <SignOutButton type="button" onClick={signOut}>
          {t('nav.signOut')}
        </SignOutButton>
      </li>
    </>
  )
}
