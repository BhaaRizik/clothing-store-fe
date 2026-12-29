import { useTranslation } from 'react-i18next'
import styled, { keyframes } from 'styled-components'

const spin = keyframes`
  to { transform: rotate(360deg); }
`

const Wrapper = styled.div`
  display: flex;
  align-items: center;
  justify-content: center;
  gap: ${({ theme }) => theme.space.sm};
  padding: ${({ theme }) => theme.space.xxl};
  color: ${({ theme }) => theme.colors.textMuted};
  font-size: ${({ theme }) => theme.fontSizes.sm};
`

const Spinner = styled.span`
  flex: none;
  inline-size: ${({ theme }) => theme.sizes.spinner};
  block-size: ${({ theme }) => theme.sizes.spinner};
  border: ${({ theme }) => `${theme.sizes.spinnerBorder} solid ${theme.colors.border}`};
  border-block-start-color: ${({ theme }) => theme.colors.primary};
  border-radius: 50%;
  animation: ${spin} ${({ theme }) => `${theme.motion.duration.spin} ${theme.motion.easing.linear}`} infinite;
`

type LoadingStateProps = {
  label?: string
}

/**
 * Spinner with a visible label. The label is what communicates loading under reduced motion (the spinner stops) and
 * is announced through `role="status"`.
 */
export function LoadingState({ label }: LoadingStateProps) {
  const { t } = useTranslation('common')
  return (
    <Wrapper role="status">
      <Spinner aria-hidden="true" />
      <span>{label ?? t('state.loading')}</span>
    </Wrapper>
  )
}
