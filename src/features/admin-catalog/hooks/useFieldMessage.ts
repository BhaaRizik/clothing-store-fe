import type { FieldError } from 'react-hook-form'
import { useTranslation } from 'react-i18next'
import { isValidationKey } from '../schemas/fieldRules'

/** Translates a field's validation message; a backend message (not one of our keys) is shown as delivered. */
export function useFieldMessage() {
  const { t } = useTranslation('adminCatalog')
  return (error: FieldError | undefined): string | null => {
    const message = error?.message
    if (!message) return null
    return isValidationKey(message) ? t(`validation.${message}`) : message
  }
}
