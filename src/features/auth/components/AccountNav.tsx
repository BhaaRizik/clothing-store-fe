import { useTranslation } from 'react-i18next'
import { NavLink } from 'react-router'
import styled from 'styled-components'
import { AccountIcon, SignOutIcon } from '@/shared/components/icons'
import { HeaderUtilityLabel, headerUtilityStyles } from '@/shared/components/layout/navLinkStyles'
import { useCustomerSession } from '../hooks/customerSessionStore'
import { useCustomerDataReset } from '../hooks/useCustomerDataReset'
import { useCustomerSignOut } from '../hooks/useCustomerSignOut'
import { ACCOUNT_HOME_PATH, SIGN_IN_PATH } from '../utils/authRedirect'

const Item = styled(NavLink)`
  ${headerUtilityStyles}
`

const SignOutButton = styled.button`
  ${headerUtilityStyles}
`

/**
 * Header list items: "Sign in" when signed out; "My orders" and "Sign out" when signed in. Icon-only below 768 (the
 * text stays as the accessible name), icon + text from 768.
 */
export function AccountNav() {
  const { t } = useTranslation('auth')
  const session = useCustomerSession()
  const signOut = useCustomerSignOut()
  useCustomerDataReset()

  if (!session) {
    return (
      <li>
        <Item to={SIGN_IN_PATH}>
          <AccountIcon />
          <HeaderUtilityLabel>{t('nav.signIn')}</HeaderUtilityLabel>
        </Item>
      </li>
    )
  }
  return (
    <>
      <li>
        <Item to={ACCOUNT_HOME_PATH}>
          <AccountIcon />
          <HeaderUtilityLabel>{t('nav.myOrders')}</HeaderUtilityLabel>
        </Item>
      </li>
      <li>
        <SignOutButton type="button" onClick={signOut}>
          <SignOutIcon />
          <HeaderUtilityLabel>{t('nav.signOut')}</HeaderUtilityLabel>
        </SignOutButton>
      </li>
    </>
  )
}
