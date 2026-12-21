import { useTranslation } from 'react-i18next'
import { Button } from '@/shared/components/ui/Button'
import { VisuallyHidden } from '@/shared/components/ui/VisuallyHidden'
import { useLanguage } from '@/shared/i18n/useLanguage'
import { useLocaleFormat } from '@/shared/i18n/useLocaleFormat'
import type { AdminCategory } from '../types/adminCatalog'
import { textIn } from '../utils/localized'
import { ActiveBadge } from './ActiveBadge'
import { Code, RowActions, Table, TableScroller } from './styles'

type CategoryTableProps = {
  categories: AdminCategory[]
  /** Id of the category whose status is being changed (its button is busy). */
  changingId: string | null
  onEdit: (category: AdminCategory, trigger: HTMLElement) => void
  onToggleActive: (category: AdminCategory) => void
}

/** Categories in display order with their status, product counts and actions. */
export function CategoryTable({ categories, changingId, onEdit, onToggleActive }: CategoryTableProps) {
  const { t } = useTranslation('adminCatalog')
  const { language } = useLanguage()
  const { formatNumber } = useLocaleFormat()
  const sorted = [...categories].sort((a, b) => a.displayOrder - b.displayOrder)

  return (
    <TableScroller>
      <Table>
        <caption>
          <VisuallyHidden>{t('categories.caption')}</VisuallyHidden>
        </caption>
        <thead>
          <tr>
            <th scope="col">{t('categories.columns.name')}</th>
            <th scope="col">{t('categories.columns.slug')}</th>
            <th scope="col" className="numeric">
              {t('categories.columns.displayOrder')}
            </th>
            <th scope="col" className="numeric">
              {t('categories.columns.products')}
            </th>
            <th scope="col">{t('categories.columns.status')}</th>
            <th scope="col">{t('categories.columns.actions')}</th>
          </tr>
        </thead>
        <tbody>
          {sorted.map((category) => {
            const name = textIn(category.name, language)
            const changing = changingId === category.id
            return (
              <tr key={category.id}>
                <th scope="row">
                  <bdi>{name}</bdi>
                </th>
                <td>
                  <Code dir="ltr">{category.slug}</Code>
                </td>
                <td className="numeric">{formatNumber(category.displayOrder)}</td>
                <td className="numeric">
                  {t('categories.productCounts', {
                    active: formatNumber(category.activeProductCount),
                    total: formatNumber(category.productCount),
                  })}
                </td>
                <td>
                  <ActiveBadge active={category.active} />
                </td>
                <td>
                  <RowActions>
                    <Button
                      variant="secondary"
                      aria-label={t('actions.editItem', { name })}
                      onClick={(event) => onEdit(category, event.currentTarget)}
                    >
                      {t('actions.edit')}
                    </Button>
                    <Button
                      variant="secondary"
                      disabled={changingId !== null}
                      aria-busy={changing || undefined}
                      aria-label={category.active ? t('actions.deactivateItem', { name }) : t('actions.activateItem', { name })}
                      onClick={() => onToggleActive(category)}
                    >
                      {category.active ? t('actions.deactivate') : t('actions.activate')}
                    </Button>
                  </RowActions>
                </td>
              </tr>
            )
          })}
        </tbody>
      </Table>
    </TableScroller>
  )
}
