import { useTranslation } from 'react-i18next'
import styled from 'styled-components'

const Notice = styled.p`
  margin-bottom: ${({ theme }) => theme.space.md};
  padding: ${({ theme }) => `${theme.space.xs} ${theme.space.sm}`};
  font-size: ${({ theme }) => theme.fontSizes.sm};
  color: ${({ theme }) => theme.colors.textMuted};
  background: ${({ theme }) => theme.colors.surface};
  border-inline-start: 3px solid ${({ theme }) => theme.colors.border};
  border-radius: ${({ theme }) => theme.radii.sm};
`

/** Non-blocking notice shown when a background refresh fails but previously loaded content is still shown. */
export function RefreshErrorNotice() {
  const { t } = useTranslation('common')
  return <Notice role="status">{t('state.refreshFailed')}</Notice>
}
