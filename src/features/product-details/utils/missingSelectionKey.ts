import type { VariantDimension } from '../hooks/useVariantSelection'

export type MissingSelectionKey = 'select.color' | 'select.size' | 'select.colorAndSize'

const MISSING_KEYS: Record<VariantDimension, MissingSelectionKey> = {
  color: 'select.color',
  size: 'select.size',
}

/** Translation key (`productDetails` namespace) of the prompt for the options still to be chosen, or null when complete. */
export function missingSelectionKey(missing: VariantDimension[]): MissingSelectionKey | null {
  if (missing.length > 1) return 'select.colorAndSize'
  const [first] = missing
  return first ? MISSING_KEYS[first] : null
}
