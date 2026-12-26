import styled from 'styled-components'

const Dot = styled.span<{ $hex: string | null }>`
  display: inline-block;
  flex-shrink: 0;
  width: 1.25rem;
  height: 1.25rem;
  border-radius: ${({ theme }) => theme.radii.pill};
  border: 1px solid ${({ theme }) => theme.colors.border};
  background: ${({ $hex, theme }) =>
    $hex ?? `repeating-linear-gradient(45deg, ${theme.colors.surfaceMuted} 0 3px, ${theme.colors.background} 3px 6px)`};
`

/**
 * A decorative color dot; the color's name is always shown next to it. `hexCode` must already be checked with
 * `safeHex` (anything else could inject CSS); without one a neutral pattern is shown.
 */
export function Swatch({ hexCode }: { hexCode: string | null }) {
  return <Dot $hex={hexCode} data-swatch={hexCode ?? 'fallback'} aria-hidden="true" />
}
