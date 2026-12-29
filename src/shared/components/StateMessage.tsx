import { useId, type ReactNode } from 'react'
import styled, { css } from 'styled-components'
import { serifDisplay } from '@/shared/theme/scriptStyles'
import { media } from '@/shared/theme/theme'
import { AlertIcon, CheckIcon } from './icons'

type Tone = 'neutral' | 'success' | 'error'

const Wrapper = styled.section<{ $tone: Tone }>`
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: ${({ theme }) => theme.space.sm};
  padding: ${({ theme }) => `${theme.space.xxl} ${theme.space.md}`};
  text-align: center;
  border-radius: ${({ theme }) => theme.radii.none};

  ${({ $tone }) =>
    $tone === 'neutral'
      ? css`
          background: ${({ theme }) => theme.colors.surface};
          border: ${({ theme }) => `${theme.borders.hairline} solid ${theme.colors.borderSubtle}`};
        `
      : css`
          background: ${({ theme }) => ($tone === 'success' ? theme.colors.successSurface : theme.colors.dangerSurface)};
        `}

  ${media.md} {
    padding: ${({ theme }) => `${theme.space.xxxl} ${theme.space.xl}`};
  }
`

const ToneIcon = styled.span<{ $tone: Tone }>`
  display: inline-flex;
  color: ${({ theme, $tone }) => ($tone === 'success' ? theme.colors.success : theme.colors.danger)};
`

const Title = styled.h2`
  font-weight: ${({ theme }) => theme.fontWeights.display};
  color: ${({ theme }) => theme.colors.text};
  text-wrap: balance;
  overflow-wrap: anywhere;
  ${serifDisplay(
    (theme) => theme.fontSizes.xl,
    (theme) => theme.lineHeights.tight,
  )}
`

const Description = styled.p<{ $tone: Tone }>`
  max-width: ${({ theme }) => theme.sizes.stateDescriptionMaxInline};
  color: ${({ theme, $tone }) => ($tone === 'error' ? theme.colors.danger : theme.colors.textMuted)};
`

const Actions = styled.div`
  display: flex;
  flex-wrap: wrap;
  justify-content: center;
  gap: ${({ theme }) => theme.space.sm};
  margin-block-start: ${({ theme }) => theme.space.xs};
`

export type StateMessageProps = {
  title: string
  description?: string
  /** Next useful action(s): links or buttons. Empty states should always offer one. */
  actions?: ReactNode
  /** `status` for a success message that appears after an action; `alert` is reserved for errors. */
  role?: 'alert' | 'status'
  /**
   * Heading level of the title. Use 'h1' when the message replaces the whole page
   * (not-found / page-level error) so every screen has exactly one h1; 'h3' inside a section with its own h2.
   */
  titleAs?: 'h1' | 'h2' | 'h3'
  /** `neutral` (default) for empty / not-found, `success` after a completed action, `error` for failures. */
  tone?: Tone
}

/** Generic empty / not-found / success / error message block with optional next actions. */
export function StateMessage({ title, description, actions, role, titleAs = 'h2', tone = 'neutral' }: StateMessageProps) {
  const titleId = useId()
  return (
    <Wrapper aria-labelledby={titleId} role={role} $tone={tone}>
      {tone !== 'neutral' && (
        <ToneIcon $tone={tone}>{tone === 'success' ? <CheckIcon size="state" /> : <AlertIcon size="state" />}</ToneIcon>
      )}
      <Title as={titleAs} id={titleId}>
        {title}
      </Title>
      {description && <Description $tone={tone}>{description}</Description>}
      {actions && <Actions>{actions}</Actions>}
    </Wrapper>
  )
}
