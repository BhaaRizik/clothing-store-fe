import { useTranslation } from 'react-i18next'
import { useSearchParams } from 'react-router'
import { PageTitle } from '@/shared/components/ui/PageTitle'
import { Alternative, Card, Description, TextLink } from '../components/authStyles'
import { SignInForm } from '../components/SignInForm'
import { REDIRECT_PARAM, registerPath } from '../utils/authRedirect'

export function SignInPage() {
  const { t } = useTranslation('auth')
  const { t: tCommon } = useTranslation('common')
  const [searchParams] = useSearchParams()
  const redirect = searchParams.get(REDIRECT_PARAM)

  return (
    <>
      <title>{tCommon('meta.pageTitle', { page: t('signIn.pageTitle') })}</title>
      <Card aria-labelledby="sign-in-title">
        <header>
          <PageTitle id="sign-in-title">{t('signIn.title')}</PageTitle>
          <Description>{t('signIn.description')}</Description>
        </header>
        <SignInForm redirect={redirect} />
        <Alternative>
          {t('signIn.noAccount')} <TextLink to={registerPath(redirect)}>{t('signIn.registerLink')}</TextLink>
        </Alternative>
      </Card>
    </>
  )
}
