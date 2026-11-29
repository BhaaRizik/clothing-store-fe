import { useTranslation } from 'react-i18next'
import { StateMessage } from '@/shared/components/StateMessage'
import { Button, ButtonLink } from '@/shared/components/ui/Button'

/** Route error boundary: unexpected render/loader errors (e.g. a failed lazy chunk). */
export function RouteErrorPage() {
  const { t } = useTranslation('common')
  return (
    <StateMessage
      role="alert"
      titleAs="h1"
      title={t('routeError.title')}
      description={t('routeError.description')}
      actions={
        <>
          <Button onClick={() => window.location.reload()}>{t('actions.reloadPage')}</Button>
          <ButtonLink to="/categories" variant="secondary">
            {t('actions.browseCategories')}
          </ButtonLink>
        </>
      }
    />
  )
}
