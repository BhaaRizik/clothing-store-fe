import type { ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import { describeError } from '../api/errorCopy'
import { StateMessage, type StateMessageProps } from './StateMessage'
import { Button } from './ui/Button'

type ErrorStateProps = {
  title?: string
  description?: string
  /** The failure being shown. Without an explicit title/description, the copy matches its kind (network, timeout, server). */
  error?: unknown
  onRetry: () => void
  /** Extra actions shown next to the retry button. */
  actions?: ReactNode
  titleAs?: StateMessageProps['titleAs']
}

export function ErrorState({ title, description, error, onRetry, actions, titleAs }: ErrorStateProps) {
  const { t } = useTranslation('common')
  const copy = describeError(error, t)
  return (
    <StateMessage
      role="alert"
      tone="error"
      title={title ?? copy.title}
      description={description ?? copy.description}
      titleAs={titleAs}
      actions={
        <>
          <Button variant="primary" onClick={onRetry}>{t('actions.tryAgain')}</Button>
          {actions}
        </>
      }
    />
  )
}
