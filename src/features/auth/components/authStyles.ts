import { Link } from 'react-router'
import styled from 'styled-components'
import { Button } from '@/shared/components/ui/Button'
import { media } from '@/shared/theme/theme'

export const Card = styled.section`
  width: 100%;
  max-width: 440px;
  margin: 0 auto;
  display: flex;
  flex-direction: column;
  gap: ${({ theme }) => theme.space.lg};

  ${media.sm} {
    padding: ${({ theme }) => theme.space.xl};
    border: 1px solid ${({ theme }) => theme.colors.border};
    border-radius: ${({ theme }) => theme.radii.lg};
    box-shadow: ${({ theme }) => theme.shadows.card};
  }
`

export const Description = styled.p`
  margin-top: ${({ theme }) => theme.space.xs};
  color: ${({ theme }) => theme.colors.textMuted};
`

export const Form = styled.form`
  display: flex;
  flex-direction: column;
  gap: ${({ theme }) => theme.space.md};
`

/** Live region for form-level failures; empty (and invisible) until there is something to say. */
export const FormAlert = styled.div`
  &:not(:empty) {
    padding: ${({ theme }) => `${theme.space.sm} ${theme.space.md}`};
    border: 1px solid ${({ theme }) => theme.colors.danger};
    border-radius: ${({ theme }) => theme.radii.md};
    color: ${({ theme }) => theme.colors.danger};
    background: ${({ theme }) => theme.colors.surface};
  }
`

export const SubmitButton = styled(Button)`
  width: 100%;
`

export const TextLink = styled(Link)`
  font-weight: ${({ theme }) => theme.fontWeights.medium};
  text-underline-offset: 0.2em;

  &:focus-visible {
    outline: 3px solid ${({ theme }) => theme.colors.focus};
    outline-offset: 2px;
  }
`

export const Alternative = styled.p`
  text-align: center;
  color: ${({ theme }) => theme.colors.textMuted};
`
