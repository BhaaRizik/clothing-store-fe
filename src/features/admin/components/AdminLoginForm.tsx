import { zodResolver } from '@hookform/resolvers/zod'
import { useEffect, useId, useRef, useState } from 'react'
import { useForm, type FieldError } from 'react-hook-form'
import { useTranslation } from 'react-i18next'
import { useNavigate } from 'react-router'
import styled from 'styled-components'
import { describeError } from '@/shared/api/errorCopy'
import { Button } from '@/shared/components/ui/Button'
import { useAdminLogin } from '../hooks/useAdminLogin'
import {
  adminLoginSchema,
  EMAIL_MAX_LENGTH,
  isValidationKey,
  PASSWORD_MAX_LENGTH,
  type AdminLoginFormInput,
  type AdminLoginFormValues,
  type ValidationKey,
} from '../schemas/adminSchemas'
import { toLoginFailure, type LoginFailure } from '../utils/loginFailure'
import { safeAdminRedirect } from '../utils/safeRedirect'

const Form = styled.form`
  display: flex;
  flex-direction: column;
  gap: ${({ theme }) => theme.space.md};
`

const Field = styled.div`
  display: flex;
  flex-direction: column;
  gap: ${({ theme }) => theme.space.xxs};
`

const Label = styled.label`
  font-weight: ${({ theme }) => theme.fontWeights.medium};
`

const Input = styled.input`
  min-height: 44px;
  padding: ${({ theme }) => `${theme.space.xs} ${theme.space.sm}`};
  border: 1px solid ${({ theme }) => theme.colors.border};
  border-radius: ${({ theme }) => theme.radii.md};
  background: ${({ theme }) => theme.colors.background};
  color: ${({ theme }) => theme.colors.text};
  font: inherit;

  &[aria-invalid='true'] {
    border-color: ${({ theme }) => theme.colors.danger};
  }

  &:focus-visible {
    outline: 3px solid ${({ theme }) => theme.colors.focus};
    outline-offset: 2px;
  }
`

const FieldMessage = styled.p`
  color: ${({ theme }) => theme.colors.danger};
  font-size: ${({ theme }) => theme.fontSizes.sm};
`

const FormAlert = styled.div`
  &:not(:empty) {
    padding: ${({ theme }) => `${theme.space.sm} ${theme.space.md}`};
    border: 1px solid ${({ theme }) => theme.colors.danger};
    border-radius: ${({ theme }) => theme.radii.md};
    color: ${({ theme }) => theme.colors.danger};
    background: ${({ theme }) => theme.colors.surface};
  }
`

const SubmitButton = styled(Button)`
  width: 100%;
`

type FormFailure = Exclude<LoginFailure, { kind: 'fields' }>

type LoginFormProps = {
  /** Requested `redirectTo`; only safe admin paths are followed. */
  redirectTo: string | null
}

/** Admin sign-in: email and password, validated before sending; failures are shown without revealing which part was wrong. */
export function AdminLoginForm({ redirectTo }: LoginFormProps) {
  const { t } = useTranslation('admin')
  const { t: tCommon } = useTranslation('common')
  const navigate = useNavigate()
  const login = useAdminLogin()
  const [failure, setFailure] = useState<FormFailure | null>(null)
  const submitRef = useRef<HTMLButtonElement>(null)
  const emailId = useId()
  const passwordId = useId()
  const {
    register,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<AdminLoginFormInput, unknown, AdminLoginFormValues>({
    resolver: zodResolver(adminLoginSchema),
    defaultValues: { email: '', password: '' },
    shouldFocusError: true,
  })

  // The submit button was disabled while sending, which drops keyboard focus: give it back after a failure.
  useEffect(() => {
    if (failure && !isSubmitting) submitRef.current?.focus()
  }, [failure, isSubmitting])

  const onSubmit = handleSubmit(async (values) => {
    setFailure(null)
    try {
      await login.mutateAsync(values)
      void navigate(safeAdminRedirect(redirectTo), { replace: true })
    } catch (error) {
      const result = toLoginFailure(error)
      if (result.kind === 'fields') {
        result.fields.forEach((field, index) =>
          setError(field, { type: 'server', message: 'invalid' satisfies ValidationKey }, { shouldFocus: index === 0 }),
        )
      } else {
        setFailure(result)
      }
    }
  })

  const failureMessage = (value: FormFailure): string => {
    switch (value.kind) {
      case 'invalidCredentials':
        return t('login.errors.invalidCredentials')
      case 'tooManyAttempts':
        return value.minutes === null
          ? t('login.errors.tooManyAttemptsLater')
          : t('login.errors.tooManyAttempts', { count: value.minutes })
      case 'unexpected':
        return describeError(value.error, tCommon).description
    }
  }

  const fieldMessage = (error: FieldError | undefined): string | null => {
    if (!error) return null
    const key = isValidationKey(error.message) ? error.message : 'invalid'
    return t(`validation.${key}`, { emailMax: EMAIL_MAX_LENGTH, passwordMax: PASSWORD_MAX_LENGTH })
  }

  const emailError = fieldMessage(errors.email)
  const passwordError = fieldMessage(errors.password)

  return (
    <Form noValidate onSubmit={(event) => void onSubmit(event)}>
      <FormAlert role="alert">{failure && failureMessage(failure)}</FormAlert>

      <Field>
        <Label htmlFor={emailId}>{t('login.email')}</Label>
        <Input
          id={emailId}
          type="email"
          autoComplete="username"
          inputMode="email"
          spellCheck={false}
          aria-invalid={emailError ? true : undefined}
          aria-describedby={emailError ? `${emailId}-error` : undefined}
          {...register('email')}
        />
        {emailError && <FieldMessage id={`${emailId}-error`}>{emailError}</FieldMessage>}
      </Field>

      <Field>
        <Label htmlFor={passwordId}>{t('login.password')}</Label>
        <Input
          id={passwordId}
          type="password"
          autoComplete="current-password"
          aria-invalid={passwordError ? true : undefined}
          aria-describedby={passwordError ? `${passwordId}-error` : undefined}
          {...register('password')}
        />
        {passwordError && <FieldMessage id={`${passwordId}-error`}>{passwordError}</FieldMessage>}
      </Field>

      <SubmitButton ref={submitRef} type="submit" disabled={isSubmitting}>
        {isSubmitting ? t('login.submitting') : t('login.submit')}
      </SubmitButton>
    </Form>
  )
}
