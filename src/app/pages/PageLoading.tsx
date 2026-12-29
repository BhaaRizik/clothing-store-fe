import { useTranslation } from 'react-i18next'
import styled from 'styled-components'
import { LoadingState } from '@/shared/components/LoadingState'

/** Keeps the page's height while a lazy route loads, so the footer does not jump up and back. */
const Wrapper = styled.div`
  display: flex;
  align-items: center;
  justify-content: center;
  min-block-size: ${({ theme }) => theme.layout.pageLoadingMinHeight};
`

/** Shown while the first route (lazy page chunk) loads. */
export function PageLoading() {
  const { t } = useTranslation('common')
  return (
    <Wrapper>
      <LoadingState label={t('state.loadingPage')} />
    </Wrapper>
  )
}
