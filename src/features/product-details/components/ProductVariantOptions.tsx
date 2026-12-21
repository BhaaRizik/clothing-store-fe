import { useTranslation } from 'react-i18next'
import styled, { css } from 'styled-components'
import type { VariantDimension, VariantSelection } from '../hooks/useVariantSelection'
import type { ProductVariant } from '../types/productDetails'
import { missingSelectionKey, type MissingSelectionKey } from '../utils/missingSelectionKey'
import { VariantSelector } from './VariantSelector'

const Section = styled.section`
  display: flex;
  flex-direction: column;
  gap: ${({ theme }) => theme.space.md};
  min-width: 0;
`

type Tone = 'hint' | 'inStock' | 'outOfStock'

const Status = styled.p<{ $tone: Tone }>`
  display: flex;
  align-items: center;
  gap: ${({ theme }) => theme.space.xs};
  font-weight: ${({ theme }) => theme.fontWeights.medium};
  color: ${({ theme }) => theme.colors.text};

  ${({ $tone, theme }) =>
    $tone === 'hint' &&
    css`
      font-weight: ${theme.fontWeights.regular};
      color: ${theme.colors.textMuted};
    `}
  ${({ $tone, theme }) =>
    $tone === 'outOfStock' &&
    css`
      color: ${theme.colors.danger};
    `}
`

type StatusKey = MissingSelectionKey | 'inStock' | 'outOfStock' | 'currentlyUnavailable'

function statusFor(
  missing: VariantDimension[],
  variant: ProductVariant | null,
  soldOut: boolean,
): { tone: Tone; messageKey: StatusKey } {
  // Nothing to choose between when every variant is out of stock: say so instead of asking for a selection.
  if (soldOut && !variant) return { tone: 'outOfStock', messageKey: 'outOfStock' }
  const missingKey = missingSelectionKey(missing)
  if (missingKey) return { tone: 'hint', messageKey: missingKey }
  if (variant?.available) return { tone: 'inStock', messageKey: 'inStock' }
  return { tone: 'outOfStock', messageKey: variant ? 'outOfStock' : 'currentlyUnavailable' }
}

const ICONS: Partial<Record<Tone, string>> = { inStock: '✓', outOfStock: '✕' }

type ProductVariantOptionsProps = {
  /** Owned by the parent (see `useVariantSelection`) so the gallery can follow the selected color. */
  selection: VariantSelection
  /** Every variant is out of stock. */
  soldOut?: boolean
}

/** Variant selector plus the live availability status for the exact combination. */
export function ProductVariantOptions({ selection, soldOut = false }: ProductVariantOptionsProps) {
  const { t } = useTranslation('productDetails')
  const { tone, messageKey } = statusFor(selection.missingSelections, selection.selectedVariant, soldOut)
  const icon = ICONS[tone]

  return (
    <Section aria-label={t('options.label')}>
      <VariantSelector
        colors={selection.colors}
        sizes={selection.sizes}
        selectedColor={selection.selectedColor}
        selectedSize={selection.selectedSize}
        onSelectColor={selection.selectColor}
        onSelectSize={selection.selectSize}
      />
      <Status $tone={tone} role="status" aria-live="polite">
        {icon && <span aria-hidden="true">{icon}</span>}
        {t(messageKey)}
      </Status>
    </Section>
  )
}
