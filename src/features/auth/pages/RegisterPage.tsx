import { useTranslation } from 'react-i18next'
import { useSearchParams } from 'react-router'
import { PageTitle } from '@/shared/components/ui/PageTitle'
import { Alternative, Card, Description, TextLink } from '../components/authStyles'
import { RegisterForm } from '../components/RegisterForm'
import { REDIRECT_PARAM, signInPath } from '../utils/authRedirect'

export function RegisterPage() {
  const { t } = useTranslation('auth')
  const { t: tCommon } = useTranslation('common')
  const [searchParams] = useSearchParams()
  const redirect = searchParams.get(REDIRECT_PARAM)

  return (
    <>
      <title>{tCommon('meta.pageTitle', { page: t('register.pageTitle') })}</title>
      <Card aria-labelledby="register-title">
        <header>
          <PageTitle id="register-title">{t('register.title')}</PageTitle>
          <Description>{t('register.description')}</Description>
        </header>
        <RegisterForm redirect={redirect} />
        <Alternative>
          {t('register.haveAccount')} <TextLink to={signInPath(redirect)}>{t('register.signInLink')}</TextLink>
        </Alternative>
      </Card>
    </>
  )
}
