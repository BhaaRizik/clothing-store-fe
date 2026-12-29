import type { ReactNode } from 'react'
import styled from 'styled-components'
import { iconBefore } from '@/shared/components/icons'
import { controlStyles, selectChevronStyles } from './controlStyles'

export const Fieldset = styled.fieldset`
  display: flex;
  flex-direction: column;
  gap: ${({ theme }) => theme.space.md};
  min-width: 0;
  margin: 0;
  padding: 0;
  border: 0;
`

export const Legend = styled.legend`
  margin-block-end: ${({ theme }) => theme.space.sm};
  padding: 0;
  font-size: ${({ theme }) => theme.fontSizes.lg};
  font-weight: ${({ theme }) => theme.fontWeights.medium};
`

const Field = styled.div`
  display: flex;
  flex-direction: column;
  gap: ${({ theme }) => theme.space.xs};
  min-width: 0;
`

const Label = styled.label`
  font-size: ${({ theme }) => theme.fontSizes.md};
  font-weight: ${({ theme }) => theme.fontWeights.medium};
  color: ${({ theme }) => theme.colors.text};
`

export const Input = styled.input`
  ${controlStyles}
`

export const Select = styled.select`
  ${controlStyles}
  ${selectChevronStyles}
  padding-inline-end: ${({ theme }) => theme.space.xl2};
`

export const TextArea = styled.textarea`
  ${controlStyles}
  min-height: ${({ theme }) => theme.sizes.textAreaMinHeight};
  padding-block: ${({ theme }) => theme.space.sm};
  resize: vertical;
`

/**
 * Field-level error: alert icon + text (never colour alone). The icon sits in the inline-start padding so the text
 * and an optional action link keep flowing inline.
 */
export const FieldMessage = styled.p`
  position: relative;
  padding-inline-start: ${({ theme }) => `calc(${theme.sizes.iconInline} + ${theme.space.xxs})`};
  color: ${({ theme }) => theme.colors.danger};
  font-size: ${({ theme }) => theme.fontSizes.sm};
  ${iconBefore('alert', (theme) => theme.sizes.iconInline)}

  &::before {
    position: absolute;
    inset-inline-start: 0;
    inset-block-start: ${({ theme }) => theme.sizes.inlineIconNudge};
  }

  a {
    color: inherit;
    text-decoration: underline;
  }
`

/** Attributes connecting a control to its label and validation message. */
export type FieldControlProps = {
  id: string
  'aria-invalid': true | undefined
  'aria-describedby': string | undefined
}

export const FieldHint = styled.p`
  color: ${({ theme }) => theme.colors.textMuted};
  font-size: ${({ theme }) => theme.fontSizes.sm};
  line-height: ${({ theme }) => theme.lineHeights.relaxed};
`

type FormFieldProps = {
  id: string
  label: string
  /** Translated validation message, if the value is invalid. */
  error: string | null
  /** Optional guidance shown under the control and announced as part of its description. */
  hint?: string
  /** Optional next step shown after the validation message (e.g. a link). */
  errorAction?: ReactNode
  children: (control: FieldControlProps) => ReactNode
}

/** A labelled control whose hint and validation message are announced as its description. */
export function FormField({ id, label, error, hint, errorAction, children }: FormFieldProps) {
  const errorId = `${id}-error`
  const hintId = `${id}-hint`
  const describedBy = [hint ? hintId : null, error ? errorId : null].filter(Boolean).join(' ') || undefined
  return (
    <Field>
      <Label htmlFor={id}>{label}</Label>
      {children({ id, 'aria-invalid': error ? true : undefined, 'aria-describedby': describedBy })}
      {hint && <FieldHint id={hintId}>{hint}</FieldHint>}
      {error && (
        <FieldMessage id={errorId}>
          {error}
          {errorAction && <> {errorAction}</>}
        </FieldMessage>
      )}
    </Field>
  )
}
