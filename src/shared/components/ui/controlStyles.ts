import { css } from 'styled-components'
import { iconDataUrl } from '@/shared/components/icons'
import { fastTransition } from '@/shared/theme/scriptStyles'

/** Shared look of text inputs, selects and text areas (components.md §5). Focus uses the global ring. */
export const controlStyles = css`
  width: 100%;
  min-height: ${({ theme }) => theme.layout.controlHeight};
  padding-block: ${({ theme }) => theme.space.xs};
  padding-inline: ${({ theme }) => theme.space.sm};
  border: ${({ theme }) => `${theme.borders.hairline} solid ${theme.colors.border}`};
  border-radius: ${({ theme }) => theme.radii.none};
  background-color: ${({ theme }) => theme.colors.background};
  color: ${({ theme }) => theme.colors.text};
  font: inherit;
  ${fastTransition('border-color', 'background-color', 'color')}

  &::placeholder {
    color: ${({ theme }) => theme.colors.textMuted};
    opacity: 1;
  }

  &:hover:not(:disabled) {
    border-color: ${({ theme }) => theme.colors.text};
  }

  &[aria-invalid='true'] {
    border-color: ${({ theme }) => theme.colors.danger};
    box-shadow: inset 0 0 0 ${({ theme }) => `${theme.borders.hairline} ${theme.colors.danger}`};
  }

  &[aria-invalid='true']:focus-visible {
    box-shadow:
      inset 0 0 0 ${({ theme }) => `${theme.borders.hairline} ${theme.colors.danger}`},
      0 0 0 ${({ theme }) => theme.focusRing.halo} var(--focus-halo);
  }

  &:disabled {
    background-color: ${({ theme }) => theme.colors.surface};
    color: ${({ theme }) => theme.colors.textMuted};
    border-color: ${({ theme }) => theme.colors.borderSubtle};
    cursor: not-allowed;
  }
`

/**
 * Native select chevron as a background image (a `select` cannot have pseudo-elements), stroked in `textMuted` and
 * placed at the inline-end (it points down, so it needs no mirroring; only its position flips in RTL).
 */
export const selectChevronStyles = css`
  appearance: none;
  background-image: ${({ theme }) => iconDataUrl('chevronDown', theme.sizes.iconStroke, theme.colors.textMuted)};
  background-repeat: no-repeat;
  background-size: ${({ theme }) => theme.sizes.chevron};
  background-position: right ${({ theme }) => theme.sizes.chevronInset} center;
  cursor: pointer;

  [dir='rtl'] & {
    background-position: left ${({ theme }) => theme.sizes.chevronInset} center;
  }

  &:disabled {
    cursor: not-allowed;
  }
`
