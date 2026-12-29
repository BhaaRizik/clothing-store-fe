import { useTranslation } from 'react-i18next'
import styled from 'styled-components'
import { visuallyHiddenStyles } from '@/shared/components/ui/visuallyHiddenStyles'

const Link = styled.a`
  position: absolute;
  inset-block-start: ${({ theme }) => theme.space.xs};
  inset-inline-start: ${({ theme }) => theme.space.md};
  z-index: ${({ theme }) => theme.zIndex.skipLink};
  padding: ${({ theme }) => `${theme.space.xs} ${theme.space.md}`};
  background: ${({ theme }) => theme.colors.primary};
  color: ${({ theme }) => theme.colors.onPrimary};
  font-weight: ${({ theme }) => theme.fontWeights.medium};
  border-radius: ${({ theme }) => theme.radii.none};
  text-decoration: none;

  &:not(:focus) {
    ${visuallyHiddenStyles}
  }
`

/** First focusable element of every shell: jumps to `#main-content`. Visually hidden until focused. */
export function SkipLink() {
  const { t } = useTranslation('common')
  return <Link href="#main-content">{t('layout.skipToContent')}</Link>
}
