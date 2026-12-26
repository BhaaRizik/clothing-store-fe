import { useId, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { isApiError } from '@/shared/api/apiError'
import { describeError } from '@/shared/api/errorCopy'
import { Button } from '@/shared/components/ui/Button'
import { useSetProductActive } from '../hooks/useProductMutations'
import type { AdminProductDetails } from '../types/adminCatalog'
import { ActiveBadge } from './ActiveBadge'
import { Actions, Muted, Notice, Panel, PanelTitle } from './styles'

type Outcome = { kind: 'activated' } | { kind: 'deactivated' } | { kind: 'notActivatable' } | { kind: 'failed'; error: unknown }

type ProductStatusPanelProps = {
  product: AdminProductDetails
  /** Whether the product's category is active; null when unknown (categories not loaded). */
  categoryActive: boolean | null
}

/**
 * The product's status and the control to change it. Only an active product is shown and sold in the store; the
 * backend refuses to activate one whose category is inactive or that has no active variant (409
 * PRODUCT_NOT_ACTIVATABLE), and the reasons it can tell in advance are shown before trying.
 */
export function ProductStatusPanel({ product, categoryActive }: ProductStatusPanelProps) {
  const { t } = useTranslation('adminCatalog')
  const { t: tCommon } = useTranslation('common')
  const titleId = useId()
  const titleRef = useRef<HTMLHeadingElement>(null)
  const setActive = useSetProductActive(product.id)
  const [outcome, setOutcome] = useState<Outcome | null>(null)
  const activeVariants = product.variants.filter((variant) => variant.active).length

  const change = () => {
    const active = !product.active
    setOutcome(null)
    setActive.mutate(active, {
      onSuccess: () => setOutcome({ kind: active ? 'activated' : 'deactivated' }),
      onError: (error) =>
        setOutcome(
          isApiError(error) && error.status === 409 && error.code === 'PRODUCT_NOT_ACTIVATABLE'
            ? { kind: 'notActivatable' }
            : { kind: 'failed', error },
        ),
      onSettled: () => titleRef.current?.focus(),
    })
  }

  const failure = (() => {
    if (outcome?.kind === 'notActivatable') return t('productStatus.notActivatable')
    if (outcome?.kind === 'failed') return `${t('productStatus.failed')} ${describeError(outcome.error, tCommon).description}`
    return null
  })()

  return (
    <Panel aria-labelledby={titleId}>
      <PanelTitle id={titleId} ref={titleRef} tabIndex={-1}>
        {t('productStatus.title')}
      </PanelTitle>
      <Actions>
        <ActiveBadge active={product.active} />
        <Muted>{product.active ? t('productStatus.activeDescription') : t('productStatus.inactiveDescription')}</Muted>
      </Actions>
      {!product.active && (activeVariants === 0 || categoryActive === false) && (
        <ul>
          {activeVariants === 0 && <li>{t('productStatus.needsActiveVariant')}</li>}
          {categoryActive === false && <li>{t('productStatus.needsActiveCategory')}</li>}
        </ul>
      )}
      <div role="status">
        {outcome?.kind === 'activated' && <Notice>{t('productStatus.activated')}</Notice>}
        {outcome?.kind === 'deactivated' && <Notice>{t('productStatus.deactivated')}</Notice>}
      </div>
      {failure && (
        <Notice $tone="danger" role="alert">
          {failure}
        </Notice>
      )}
      <Actions>
        <Button variant={product.active ? 'secondary' : 'primary'} disabled={setActive.isPending} aria-busy={setActive.isPending || undefined} onClick={change}>
          {product.active ? t('productStatus.deactivate') : t('productStatus.activate')}
        </Button>
      </Actions>
    </Panel>
  )
}
