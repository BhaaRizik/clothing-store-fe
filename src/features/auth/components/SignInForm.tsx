import { zodResolver } from '@hookform/resolvers/zod'
import { useEffect, useId, useRef, useState } from 'react'
import { useForm, type FieldError } from 'react-hook-form'
import { useTranslation } from 'react-i18next'
import { useNavigate } from 'react-router'
import { describeError } from '@/shared/api/errorCopy'
import { FormField, Input } from '@/shared/components/ui/FormField'
import { useSignIn } from '../hooks/useSignIn'
import {
  AUTH_LIMITS,
  isValidationKey,
  signInSchema,
  type SignInFormInput,
  type SignInFormValues,
  type ValidationKey,
} from '../schemas/authSchemas'
import { toSignInFailure, type SignInFailure } from '../utils/authFailure'
import { safeCustomerRedirect } from '../utils/authRedirect'
import { Form, FormAlert, SubmitButton } from './authStyles'

type FormFailure = Exclude<SignInFailure, { kind: 'fields' }>

type SignInFormProps = {
  /** Requested `?redirect=`; only safe storefront paths are followed. */
  redirect: string | null
}

/** Customer sign-in; a failure never reveals whether the email or the password was wrong. */
export function SignInForm({ redirect }: SignInFormProps) {
  const { t } = useTranslation('auth')
  const { t: tCommon } = useTranslation('common')
  const navigate = useNavigate()
  const signIn = useSignIn()
  const [failure, setFailure] = useState<FormFailure | null>(null)
  const submitRef = useRef<HTMLButtonElement>(null)
  const idPrefix = useId()
  const {
    register,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<SignInFormInput, unknown, SignInFormValues>({
    resolver: zodResolver(signInSchema),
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
      await signIn.mutateAsync(values)
      void navigate(safeCustomerRedirect(redirect), { replace: true })
    } catch (error) {
      const result = toSignInFailure(error)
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
        return t('signIn.errors.invalidCredentials')
      case 'tooManyAttempts':
        return value.minutes === null
          ? t('signIn.errors.tooManyAttemptsLater')
          : t('signIn.errors.tooManyAttempts', { count: value.minutes })
      case 'unexpected':
        return describeError(value.error, tCommon).description
    }
  }

  const message = (error: FieldError | undefined): string | null => {
    if (!error) return null
    const key = isValidationKey(error.message) ? error.message : 'invalid'
    return t(`validation.${key}`, AUTH_LIMITS)
  }

  return (
    <Form noValidate onSubmit={(event) => void onSubmit(event)} aria-busy={isSubmitting || undefined}>
      <FormAlert role="alert">{failure && failureMessage(failure)}</FormAlert>

      <FormField id={`${idPrefix}-email`} label={t('fields.email')} error={message(errors.email)}>
        {(field) => (
          <Input {...field} type="email" autoComplete="email" inputMode="email" spellCheck={false} dir="ltr" {...register('email')} />
        )}
      </FormField>

      <FormField id={`${idPrefix}-password`} label={t('fields.password')} error={message(errors.password)}>
        {(field) => <Input {...field} type="password" autoComplete="current-password" {...register('password')} />}
      </FormField>

      <SubmitButton ref={submitRef} type="submit" disabled={isSubmitting}>
        {isSubmitting ? t('signIn.submitting') : t('signIn.submit')}
      </SubmitButton>
    </Form>
  )
}
