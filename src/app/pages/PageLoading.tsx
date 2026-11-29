import { useTranslation } from 'react-i18next'
import { LoadingState } from '@/shared/components/LoadingState'

/** Shown while the first route (lazy page chunk) loads. */
export function PageLoading() {
  const { t } = useTranslation('common')
  return <LoadingState label={t('state.loadingPage')} />
}
