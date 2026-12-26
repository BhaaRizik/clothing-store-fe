import { useId } from 'react'
import type { UseFormRegisterReturn } from 'react-hook-form'
import { useTranslation } from 'react-i18next'
import { FormField, Input, TextArea } from '@/shared/components/ui/FormField'
import { directionOf, SUPPORTED_LANGUAGES, type Language } from '@/shared/i18n/language'
import { FieldGrid } from './styles'

type LocalizedFieldsProps = {
  /** The text's name, e.g. "Name"; each field is labelled "Name (Hebrew)". */
  label: string
  register: (language: Language) => UseFormRegisterReturn
  error: (language: Language) => string | null
  multiline?: boolean
  required?: boolean
}

/**
 * One field per content language. Each field is typed in its own language and direction, whatever the UI language,
 * so Hebrew/Arabic text is edited right-to-left and English left-to-right.
 */
export function LocalizedFields({ label, register, error, multiline = false, required = false }: LocalizedFieldsProps) {
  const { t } = useTranslation('adminCatalog')
  const id = useId()
  return (
    <FieldGrid>
      {SUPPORTED_LANGUAGES.map((language) => (
        <FormField
          key={language}
          id={`${id}-${language}`}
          label={t('form.inLanguage', { field: label, language: t(`languages.${language}`) })}
          error={error(language)}
        >
          {(control) =>
            multiline ? (
              <TextArea {...control} {...register(language)} lang={language} dir={directionOf(language)} rows={3} />
            ) : (
              <Input
                {...control}
                {...register(language)}
                type="text"
                lang={language}
                dir={directionOf(language)}
                aria-required={required || undefined}
                autoComplete="off"
              />
            )
          }
        </FormField>
      ))}
    </FieldGrid>
  )
}
