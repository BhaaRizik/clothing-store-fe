import { intlLocaleOf } from '@/shared/i18n/language'
import { useLanguage } from '@/shared/i18n/useLanguage'

/** Formats ISO-8601 instants in the current UI language and the browser's time zone; unparsable values give null. */
export function useDateTimeFormat() {
  const { language } = useLanguage()
  const formatter = new Intl.DateTimeFormat(intlLocaleOf(language), { dateStyle: 'medium', timeStyle: 'short' })
  return (instant: string): string | null => {
    const time = Date.parse(instant)
    return Number.isNaN(time) ? null : formatter.format(new Date(time))
  }
}
