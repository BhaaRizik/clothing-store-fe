import { useTranslation } from 'react-i18next'
import styled from 'styled-components'
import { iconBefore } from './icons'

const Notice = styled.p`
  display: flex;
  gap: ${({ theme }) => theme.space.xs};
  align-items: flex-start;
  margin-block-end: ${({ theme }) => theme.space.md};
  padding: ${({ theme }) => `${theme.space.sm} ${theme.space.md}`};
  font-size: ${({ theme }) => theme.fontSizes.sm};
  color: ${({ theme }) => theme.colors.info};
  background: ${({ theme }) => theme.colors.infoSurface};
  border-inline-start: ${({ theme }) => `${theme.borders.bar} solid ${theme.colors.borderStrong}`};
  border-radius: ${({ theme }) => theme.radii.none};
  ${iconBefore('info', (theme) => theme.sizes.iconInline)}

  &::before {
    margin-block-start: ${({ theme }) => theme.sizes.inlineIconNudge};
  }
`

/** Non-blocking notice shown when a background refresh fails but previously loaded content is still shown. */
export function RefreshErrorNotice() {
  const { t } = useTranslation('common')
  return <Notice role="status">{t('state.refreshFailed')}</Notice>
}
