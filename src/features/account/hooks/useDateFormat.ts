import { intlLocaleOf } from '@/shared/i18n/language'
import { useLanguage } from '@/shared/i18n/useLanguage'

/** Formats ISO-8601 instants as a date in the current UI language; unparsable values give null. */
export function useDateFormat() {
  const { language } = useLanguage()
  const formatter = new Intl.DateTimeFormat(intlLocaleOf(language), { dateStyle: 'medium' })
  return (instant: string): string | null => {
    const time = Date.parse(instant)
    return Number.isNaN(time) ? null : formatter.format(new Date(time))
  }
}
