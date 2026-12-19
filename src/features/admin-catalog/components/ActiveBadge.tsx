import { useTranslation } from 'react-i18next'
import { Badge } from './styles'

/** "Active" / "Inactive" as a badge; an inactive item is shown muted (the text carries the meaning). */
export function ActiveBadge({ active }: { active: boolean }) {
  const { t } = useTranslation('adminCatalog')
  return <Badge $muted={!active}>{active ? t('status.active') : t('status.inactive')}</Badge>
}
