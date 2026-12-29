import { useId, type ChangeEvent } from 'react'
import { useTranslation } from 'react-i18next'
import styled from 'styled-components'
import { Select as FieldSelect } from '@/shared/components/ui/FormField'
import { VisuallyHidden } from '@/shared/components/ui/VisuallyHidden'
import { isLanguage, LANGUAGE_NAMES, SUPPORTED_LANGUAGES } from '@/shared/i18n/language'
import { useLanguage } from '@/shared/i18n/useLanguage'

/** Compact header select: 44px touch target and the small text size (components.md §1.7). */
const Select = styled(FieldSelect)`
  width: auto;
  max-width: 100%;
  min-height: ${({ theme }) => theme.layout.touchTarget};
  padding-block: 0;
  padding-inline: ${({ theme }) => `${theme.space.sm} ${theme.space.xl}`};
  font-size: ${({ theme }) => theme.fontSizes.sm};
`

/**
 * Native language select: switches text, titles and `<html lang dir>` immediately (no reload, so the route
 * and cart are kept) and remembers the choice. Each option is labelled in its own language.
 */
export function LanguageSwitcher() {
  const id = useId()
  const { t } = useTranslation('common')
  const { language, setLanguage } = useLanguage()

  const handleChange = (event: ChangeEvent<HTMLSelectElement>) => {
    const next = event.target.value
    if (isLanguage(next)) setLanguage(next)
  }

  return (
    <div>
      <VisuallyHidden as="label" htmlFor={id}>
        {t('languageSwitcher.label')}
      </VisuallyHidden>
      <Select id={id} value={language} onChange={handleChange}>
        {SUPPORTED_LANGUAGES.map((code) => (
          <option key={code} value={code} lang={code}>
            {LANGUAGE_NAMES[code]}
          </option>
        ))}
      </Select>
    </div>
  )
}
