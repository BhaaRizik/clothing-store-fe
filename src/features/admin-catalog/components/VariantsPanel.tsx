import { useId, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import styled from 'styled-components'
import { describeError } from '@/shared/api/errorCopy'
import { StateMessage } from '@/shared/components/StateMessage'
import { Button } from '@/shared/components/ui/Button'
import { VisuallyHidden } from '@/shared/components/ui/VisuallyHidden'
import { useLanguage } from '@/shared/i18n/useLanguage'
import { useLocaleFormat } from '@/shared/i18n/useLocaleFormat'
import { safeHex } from '@/shared/utils/safeHex'
import { useVariantLabel } from '../hooks/useVariantLabel'
import { useSetVariantActive } from '../hooks/useVariantMutations'
import type { AdminProductDetails, AdminVariant } from '../types/adminCatalog'
import { textIn } from '../utils/localized'
import { ActiveBadge } from './ActiveBadge'
import { Swatch } from './Swatch'
import { VariantForm } from './VariantForm'
import { Actions, Code, Muted, Notice, Panel, PanelTitle, RowActions, Table, TableScroller } from './styles'

const ColorCell = styled.span`
  display: inline-flex;
  align-items: center;
  gap: ${({ theme }) => theme.space.xs};
`

type Editor = { mode: 'add' } | { mode: 'edit'; variantId: string }

type Outcome =
  | { kind: 'added' }
  | { kind: 'saved' }
  | { kind: 'activated'; sku: string }
  | { kind: 'deactivated'; sku: string }
  | { kind: 'failed'; sku: string; error: unknown }

/**
 * The product's variants (one per size and color) in display order: add, edit, activate and deactivate (there is
 * no delete, so orders and carts that point at a variant keep working). Customers only see active variants.
 */
export function VariantsPanel({ product }: { product: AdminProductDetails }) {
  const { t } = useTranslation('adminCatalog')
  const { t: tCommon } = useTranslation('common')
  const { language } = useLanguage()
  const { formatNumber } = useLocaleFormat()
  const variantLabel = useVariantLabel()
  const titleId = useId()
  const titleRef = useRef<HTMLHeadingElement>(null)
  const returnFocusTo = useRef<HTMLElement | null>(null)
  const setActive = useSetVariantActive(product.id)
  const [editor, setEditor] = useState<Editor | null>(null)
  const [outcome, setOutcome] = useState<Outcome | null>(null)
  const [changingId, setChangingId] = useState<string | null>(null)
  const variants = [...product.variants].sort((a, b) => a.displayOrder - b.displayOrder)
  const edited = editor?.mode === 'edit' ? variants.find((variant) => variant.id === editor.variantId) : undefined

  const openEditor = (next: Editor, trigger: HTMLElement) => {
    returnFocusTo.current = trigger
    setOutcome(null)
    setEditor(next)
  }

  const closeEditor = (result: Outcome | null) => {
    setEditor(null)
    setOutcome(result)
    queueMicrotask(() => {
      const target = returnFocusTo.current
      if (target?.isConnected) target.focus()
      else titleRef.current?.focus()
    })
  }

  const toggleActive = (variant: AdminVariant) => {
    const active = !variant.active
    setOutcome(null)
    setChangingId(variant.id)
    setActive.mutate(
      { variantId: variant.id, active },
      {
        onSuccess: () => setOutcome({ kind: active ? 'activated' : 'deactivated', sku: variant.sku }),
        onError: (error) => setOutcome({ kind: 'failed', sku: variant.sku, error }),
        onSettled: () => setChangingId(null),
      },
    )
  }

  const message = (value: Outcome): string => {
    switch (value.kind) {
      case 'added':
        return t('variants.outcome.added')
      case 'saved':
        return t('variants.outcome.saved')
      case 'activated':
        return t('variants.outcome.activated', { sku: value.sku })
      case 'deactivated':
        return t('variants.outcome.deactivated', { sku: value.sku })
      case 'failed':
        return `${t('variants.outcome.statusFailed', { sku: value.sku })} ${describeError(value.error, tCommon).description}`
    }
  }

  const addButton = (
    <Button variant={variants.length === 0 ? 'primary' : 'secondary'} onClick={(event) => openEditor({ mode: 'add' }, event.currentTarget)}>
      {t('variants.add')}
    </Button>
  )

  return (
    <Panel aria-labelledby={titleId}>
      <PanelTitle id={titleId} ref={titleRef} tabIndex={-1}>
        {t('variants.title')}
      </PanelTitle>
      <Muted>{t('variants.intro')}</Muted>

      <div role="status">{outcome && outcome.kind !== 'failed' && <Notice>{message(outcome)}</Notice>}</div>
      {outcome?.kind === 'failed' && (
        <Notice $tone="danger" role="alert">
          {message(outcome)}
        </Notice>
      )}

      {variants.length === 0 ? (
        editor === null && <StateMessage titleAs="h3" title={t('variants.emptyTitle')} description={t('variants.emptyDescription')} actions={addButton} />
      ) : (
        <>
          <Actions>{addButton}</Actions>
          <TableScroller>
            <Table>
              <caption>
                <VisuallyHidden>{t('variants.caption')}</VisuallyHidden>
              </caption>
              <thead>
                <tr>
                  <th scope="col">{t('variants.sku')}</th>
                  <th scope="col">{t('variants.size')}</th>
                  <th scope="col">{t('variants.color')}</th>
                  <th scope="col" className="numeric">
                    {t('variants.stock')}
                  </th>
                  <th scope="col">{t('variants.status')}</th>
                  <th scope="col">{t('variants.actions')}</th>
                </tr>
              </thead>
              <tbody>
                {variants.map((variant) => {
                  const label = variantLabel(variant)
                  return (
                    <tr key={variant.id}>
                      <th scope="row">
                        <Code dir="ltr">{variant.sku}</Code>
                      </th>
                      <td>
                        <bdi>{variant.size ?? t('variants.oneSize')}</bdi>
                      </td>
                      <td>
                        <ColorCell>
                          <Swatch hexCode={safeHex(variant.color.hexCode)} />
                          <bdi>{textIn(variant.color.name, language) || variant.color.code}</bdi>
                        </ColorCell>
                      </td>
                      <td className="numeric">{formatNumber(variant.stockQuantity)}</td>
                      <td>
                        <ActiveBadge active={variant.active} />
                      </td>
                      <td>
                        <RowActions>
                          <Button
                            variant="secondary"
                            aria-label={t('actions.editItem', { name: label })}
                            onClick={(event) => openEditor({ mode: 'edit', variantId: variant.id }, event.currentTarget)}
                          >
                            {t('actions.edit')}
                          </Button>
                          <Button
                            variant="secondary"
                            disabled={changingId !== null}
                            aria-busy={changingId === variant.id || undefined}
                            aria-label={variant.active ? t('actions.deactivateItem', { name: label }) : t('actions.activateItem', { name: label })}
                            onClick={() => toggleActive(variant)}
                          >
                            {variant.active ? t('actions.deactivate') : t('actions.activate')}
                          </Button>
                        </RowActions>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </Table>
          </TableScroller>
        </>
      )}

      {editor?.mode === 'add' && (
        <VariantForm productId={product.id} onSaved={() => closeEditor({ kind: 'added' })} onCancel={() => closeEditor(null)} />
      )}
      {edited && (
        <VariantForm
          key={edited.id}
          productId={product.id}
          variant={edited}
          onSaved={() => closeEditor({ kind: 'saved' })}
          onCancel={() => closeEditor(null)}
        />
      )}
    </Panel>
  )
}
