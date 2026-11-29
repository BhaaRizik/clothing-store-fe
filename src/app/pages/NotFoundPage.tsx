import { useTranslation } from 'react-i18next'
import { StateMessage } from '@/shared/components/StateMessage'
import { ButtonLink } from '@/shared/components/ui/Button'

export function NotFoundPage() {
  const { t } = useTranslation('common')
  return (
    <>
      <title>{t('meta.pageTitle', { page: t('notFound.pageTitle') })}</title>
      <StateMessage
        titleAs="h1"
        title={t('notFound.title')}
        description={t('notFound.description')}
        actions={
          <>
            <ButtonLink to="/categories">{t('actions.browseCategories')}</ButtonLink>
            <ButtonLink to="/" variant="secondary">
              {t('actions.goHome')}
            </ButtonLink>
          </>
        }
      />
    </>
  )
}
