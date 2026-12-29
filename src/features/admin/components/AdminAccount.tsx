import { useTranslation } from 'react-i18next'
import styled from 'styled-components'
import { Button } from '@/shared/components/ui/Button'
import { VisuallyHidden } from '@/shared/components/ui/VisuallyHidden'
import { useAdminProfile } from '../hooks/useAdminProfile'
import { useAdminSignOut } from '../hooks/useAdminSignOut'

const Account = styled.div`
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: ${({ theme }) => theme.space.sm};
`

const Email = styled.span`
  color: ${({ theme }) => theme.colors.textMuted};
  font-size: ${({ theme }) => theme.fontSizes.sm};
  overflow-wrap: anywhere;
`

/** The signed-in admin's email and the sign-out action; renders nothing when no admin is signed in. */
export function AdminAccount() {
  const { t } = useTranslation('admin')
  const profile = useAdminProfile()
  const signOut = useAdminSignOut()

  if (!profile) return null

  return (
    <Account>
      <Email>
        <VisuallyHidden>{t('layout.signedInLabel')} </VisuallyHidden>
        {profile.email}
      </Email>
      <Button variant="secondary" size="sm" onClick={signOut}>
        {t('layout.signOut')}
      </Button>
    </Account>
  )
}
