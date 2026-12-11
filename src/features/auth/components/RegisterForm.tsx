import { zodResolver } from '@hookform/resolvers/zod'
import { useEffect, useId, useRef, useState } from 'react'
import { useForm, type FieldError } from 'react-hook-form'
import { useTranslation } from 'react-i18next'
import { useNavigate } from 'react-router'
import { describeError } from '@/shared/api/errorCopy'
import { FormField, Input } from '@/shared/components/ui/FormField'
import { useRegister } from '../hooks/useSignIn'
import {
  AUTH_LIMITS,
  isValidationKey,
  registerSchema,
  type RegisterFormInput,
  type RegisterFormValues,
  type ValidationKey,
} from '../schemas/authSchemas'
import type { CustomerRegisterRequest } from '../types/auth'
import { toRegisterFailure } from '../utils/authFailure'
import { safeCustomerRedirect, signInPath } from '../utils/authRedirect'
import { Form, FormAlert, SubmitButton, TextLink } from './authStyles'

type RegisterFormProps = {
  /** Requested `?redirect=`; only safe storefront paths are followed. */
  redirect: string | null
}

const toRequest = ({ fullName, email, password, phone }: RegisterFormValues): CustomerRegisterRequest => ({
  fullName,
  email,
  password,
  ...(phone !== '' && { phone }),
})

/** Customer registration; on success the customer is signed in and continues where they were going. */
export function RegisterForm({ redirect }: RegisterFormProps) {
  const { t } = useTranslation('auth')
  const { t: tCommon } = useTranslation('common')
  const navigate = useNavigate()
  const registerCustomer = useRegister()
  const [unexpected, setUnexpected] = useState<{ error: unknown } | null>(null)
  const submitRef = useRef<HTMLButtonElement>(null)
  const idPrefix = useId()
  const {
    register,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<RegisterFormInput, unknown, RegisterFormValues>({
    resolver: zodResolver(registerSchema),
    defaultValues: { fullName: '', email: '', password: '', phone: '' },
    shouldFocusError: true,
  })

  useEffect(() => {
    if (unexpected && !isSubmitting) submitRef.current?.focus()
  }, [unexpected, isSubmitting])

  const onSubmit = handleSubmit(async (values) => {
    setUnexpected(null)
    try {
      await registerCustomer.mutateAsync(toRequest(values))
      void navigate(safeCustomerRedirect(redirect), { replace: true })
    } catch (error) {
      const result = toRegisterFailure(error)
      switch (result.kind) {
        case 'emailTaken':
          setError('email', { type: 'server', message: 'emailTaken' satisfies ValidationKey }, { shouldFocus: true })
          return
        case 'fields':
          result.fields.forEach((field, index) =>
            setError(field, { type: 'server', message: 'invalid' satisfies ValidationKey }, { shouldFocus: index === 0 }),
          )
          return
        case 'unexpected':
          setUnexpected({ error: result.error })
      }
    }
  })

  const message = (error: FieldError | undefined): string | null => {
    if (!error) return null
    const key = isValidationKey(error.message) ? error.message : 'invalid'
    return t(`validation.${key}`, AUTH_LIMITS)
  }

  const id = (name: string) => `${idPrefix}-${name}`
  const emailTaken = errors.email?.message === 'emailTaken'

  return (
    <Form noValidate onSubmit={(event) => void onSubmit(event)} aria-busy={isSubmitting || undefined}>
      <FormAlert role="alert">{unexpected && describeError(unexpected.error, tCommon).description}</FormAlert>

      <FormField id={id('fullName')} label={t('fields.fullName')} error={message(errors.fullName)}>
        {(field) => <Input {...field} type="text" autoComplete="name" {...register('fullName')} />}
      </FormField>

      <FormField
        id={id('email')}
        label={t('fields.email')}
        error={message(errors.email)}
        errorAction={emailTaken ? <TextLink to={signInPath(redirect)}>{t('register.signInInstead')}</TextLink> : undefined}
      >
        {(field) => (
          <Input {...field} type="email" autoComplete="email" inputMode="email" spellCheck={false} dir="ltr" {...register('email')} />
        )}
      </FormField>

      <FormField
        id={id('password')}
        label={t('fields.password')}
        hint={t('register.passwordHint', AUTH_LIMITS)}
        error={message(errors.password)}
      >
        {(field) => <Input {...field} type="password" autoComplete="new-password" {...register('password')} />}
      </FormField>

      <FormField id={id('phone')} label={t('fields.phoneOptional')} error={message(errors.phone)}>
        {(field) => <Input {...field} type="tel" autoComplete="tel" dir="ltr" {...register('phone')} />}
      </FormField>

      <SubmitButton ref={submitRef} type="submit" disabled={isSubmitting}>
        {isSubmitting ? t('register.submitting') : t('register.submit')}
      </SubmitButton>
    </Form>
  )
}
