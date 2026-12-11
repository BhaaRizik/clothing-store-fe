import { zodResolver } from '@hookform/resolvers/zod'
import { useEffect, useId, useRef, useState } from 'react'
import { useForm, useWatch, type FieldError } from 'react-hook-form'
import { useTranslation } from 'react-i18next'
import { useNavigate } from 'react-router'
import styled from 'styled-components'
import { signInPath, useCustomerSession } from '@/features/auth'
import { describeError } from '@/shared/api/errorCopy'
import { ErrorState } from '@/shared/components/ErrorState'
import { LoadingState } from '@/shared/components/LoadingState'
import { Button } from '@/shared/components/ui/Button'
import { media } from '@/shared/theme/theme'
import { useCheckoutQuote } from '../hooks/useCheckoutQuote'
import { useFollowRedirect } from '../hooks/useFollowRedirect'
import { useStartPayment } from '../hooks/useStartPayment'
import {
  checkoutSchema,
  emptyCheckoutForm,
  isValidationKey,
  LIMITS,
  toStartPaymentRequest,
  type CheckoutFormInput,
  type CheckoutFormValues,
  type ValidationKey,
} from '../schemas/checkoutSchema'
import type { CheckoutContact, CheckoutOptionsResponse } from '../types/checkout'
import { isCartGone, toPaymentFailure } from '../utils/paymentFailure'
import { CheckoutEmptyState } from './CheckoutEmptyState'
import { CheckoutSummary } from './CheckoutSummary'
import { Fieldset, FormField, Input, Legend, TextArea } from '@/shared/components/ui/FormField'
import { FulfillmentOptions } from './FulfillmentOptions'

const Layout = styled.form`
  display: grid;
  gap: ${({ theme }) => theme.space.xl};

  ${media.lg} {
    grid-template-columns: minmax(0, 3fr) minmax(0, 2fr);
    align-items: start;
  }
`

const Fields = styled.div`
  display: flex;
  flex-direction: column;
  gap: ${({ theme }) => theme.space.xl};
  min-width: 0;
`

const Row = styled.div`
  display: grid;
  gap: ${({ theme }) => theme.space.md};

  ${media.sm} {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
`

const FormAlert = styled.div`
  &:not(:empty) {
    padding: ${({ theme }) => `${theme.space.sm} ${theme.space.md}`};
    border: 1px solid ${({ theme }) => theme.colors.danger};
    border-radius: ${({ theme }) => theme.radii.md};
    color: ${({ theme }) => theme.colors.danger};
    background: ${({ theme }) => theme.colors.background};
  }

  &:focus {
    outline: 3px solid ${({ theme }) => theme.colors.focus};
    outline-offset: 2px;
  }
`

const PayButton = styled(Button)`
  width: 100%;
`

const Placeholder = styled.p`
  color: ${({ theme }) => theme.colors.textMuted};
`

type Notice = 'totalChanged' | 'itemsUnavailable' | 'redirectFailed' | { error: unknown }

type CheckoutFormProps = {
  cartId: string
  options: CheckoutOptionsResponse
  /** The cart is gone or empty on the server: the page reloads the cart and shows its empty state. */
  onCartGone: () => void
  /** The signed-in customer's details, prefilled into the (editable) contact fields. */
  contactDefaults?: Partial<CheckoutContact>
}

const CHECKOUT_PATH = '/checkout'

/**
 * Contact, fulfillment and (for delivery) address, next to the backend's quote for the chosen method. Paying sends
 * the quoted total as `expectedTotal`; if the backend's total or availability changed, the quote is reloaded and the
 * customer reviews it before paying again.
 */
export function CheckoutForm({ cartId, options, onCartGone, contactDefaults }: CheckoutFormProps) {
  const { t } = useTranslation('checkout')
  const { t: tCommon } = useTranslation('common')
  const idPrefix = useId()
  const alertRef = useRef<HTMLDivElement>(null)
  const [notice, setNotice] = useState<Notice | null>(null)
  const [redirecting, setRedirecting] = useState(false)
  const startPayment = useStartPayment()
  const followRedirect = useFollowRedirect()
  const navigate = useNavigate()
  const customerToken = useCustomerSession()?.accessToken ?? null
  const methods = options.fulfillmentMethods
  const {
    register,
    handleSubmit,
    setError,
    control,
    formState: { errors, isSubmitting },
  } = useForm<CheckoutFormInput, unknown, CheckoutFormValues>({
    resolver: zodResolver(checkoutSchema),
    defaultValues: emptyCheckoutForm(methods.length === 1 ? methods[0]?.method : undefined, contactDefaults),
    shouldFocusError: true,
  })
  // Registered in page order, so the first invalid field in the page is the one focused after validation.
  const fields = {
    fullName: register('contact.fullName'),
    email: register('contact.email'),
    phone: register('contact.phone'),
    fulfillmentMethod: register('fulfillmentMethod'),
    city: register('address.city'),
    street: register('address.street'),
    houseNumber: register('address.houseNumber'),
    apartment: register('address.apartment'),
    postalCode: register('address.postalCode'),
    notes: register('address.notes'),
  }
  const method = useWatch({ control, name: 'fulfillmentMethod' })
  const quoteQuery = useCheckoutQuote(cartId, method ?? null)
  const quote = quoteQuery.data
  const cartGone = isCartGone(quoteQuery.error)

  useEffect(() => {
    if (cartGone) onCartGone()
  }, [cartGone, onCartGone])

  // The pay button is disabled while sending, which drops keyboard focus: move it to the message instead.
  useEffect(() => {
    if (notice && !isSubmitting) alertRef.current?.focus()
  }, [notice, isSubmitting])

  if (cartGone) return <CheckoutEmptyState />

  const busy = isSubmitting || redirecting
  const quoteReady = quote !== undefined && !quoteQuery.isFetching && !quoteQuery.isPlaceholderData
  const canPay = quote === undefined || quote.canPay

  const onSubmit = handleSubmit(async (values) => {
    if (busy || !quote || !quoteReady || !quote.canPay) return
    setNotice(null)
    try {
      const payment = await startPayment.mutateAsync({ cartId, body: toStartPaymentRequest(values, quote.total), customerToken })
      setRedirecting(true)
      if (!followRedirect(payment.redirectUrl)) {
        setRedirecting(false)
        setNotice('redirectFailed')
      }
    } catch (error) {
      const failure = toPaymentFailure(error)
      switch (failure.kind) {
        case 'totalChanged':
        case 'itemsUnavailable':
          setNotice(failure.kind)
          void quoteQuery.refetch()
          return
        case 'cartGone':
          onCartGone()
          return
        case 'signInRequired':
          // The customer's session was rejected and has been ended: sign in again, then come back to checkout.
          void navigate(signInPath(CHECKOUT_PATH), { replace: true })
          return
        case 'fields':
          failure.fields.forEach((field, index) =>
            setError(field, { type: 'server', message: 'invalid' satisfies ValidationKey }, { shouldFocus: index === 0 }),
          )
          return
        case 'other':
          setNotice({ error: failure.error })
      }
    }
  })

  const noticeText = (value: Notice): string => {
    if (value === 'totalChanged') return t('errors.totalChanged')
    if (value === 'itemsUnavailable') return t('errors.itemsUnavailable')
    if (value === 'redirectFailed') return t('errors.redirectFailed')
    return `${t('errors.paymentNotStarted')} ${describeError(value.error, tCommon).description}`
  }

  const message = (error: FieldError | undefined): string | null => {
    if (!error) return null
    const key = isValidationKey(error.message) ? error.message : 'invalid'
    return t(`validation.${key}`, LIMITS)
  }

  const id = (name: string) => `${idPrefix}-${name}`

  const summaryPlaceholder = (() => {
    if (!method) return <Placeholder>{t('summary.chooseMethod')}</Placeholder>
    if (quoteQuery.isPending || (quoteQuery.isFetching && quoteQuery.isError)) return <LoadingState label={t('summary.loading')} />
    if (quoteQuery.isError) {
      return (
        <ErrorState titleAs="h3" title={t('summary.error')} error={quoteQuery.error} onRetry={() => void quoteQuery.refetch()} />
      )
    }
    return null
  })()

  return (
    <Layout noValidate onSubmit={(event) => void onSubmit(event)} aria-busy={busy}>
      <Fields>
        <FormAlert ref={alertRef} role="alert" tabIndex={-1}>
          {notice && noticeText(notice)}
        </FormAlert>

        <Fieldset>
          <Legend>{t('contact.legend')}</Legend>
          <FormField id={id('fullName')} label={t('contact.fullName')} error={message(errors.contact?.fullName)}>
            {(field) => <Input {...field} type="text" autoComplete="name" {...fields.fullName} />}
          </FormField>
          <Row>
            <FormField id={id('email')} label={t('contact.email')} error={message(errors.contact?.email)}>
              {(field) => (
                <Input
                  {...field}
                  type="email"
                  autoComplete="email"
                  inputMode="email"
                  spellCheck={false}
                  dir="ltr"
                  {...fields.email}
                />
              )}
            </FormField>
            <FormField id={id('phone')} label={t('contact.phone')} error={message(errors.contact?.phone)}>
              {(field) => <Input {...field} type="tel" autoComplete="tel" dir="ltr" {...fields.phone} />}
            </FormField>
          </Row>
        </Fieldset>

        <FulfillmentOptions
          options={methods}
          selected={method}
          registration={fields.fulfillmentMethod}
          error={message(errors.fulfillmentMethod)}
          errorId={id('fulfillment-error')}
        />

        {method === 'DELIVERY' && (
          <Fieldset>
            <Legend>{t('address.legend')}</Legend>
            <Row>
              <FormField id={id('city')} label={t('address.city')} error={message(errors.address?.city)}>
                {(field) => <Input {...field} autoComplete="address-level2" {...fields.city} />}
              </FormField>
              <FormField id={id('street')} label={t('address.street')} error={message(errors.address?.street)}>
                {(field) => <Input {...field} autoComplete="address-line1" {...fields.street} />}
              </FormField>
              <FormField id={id('houseNumber')} label={t('address.houseNumber')} error={message(errors.address?.houseNumber)}>
                {(field) => <Input {...field} {...fields.houseNumber} />}
              </FormField>
              <FormField id={id('apartment')} label={t('address.apartment')} error={message(errors.address?.apartment)}>
                {(field) => <Input {...field} autoComplete="address-line2" {...fields.apartment} />}
              </FormField>
              <FormField id={id('postalCode')} label={t('address.postalCode')} error={message(errors.address?.postalCode)}>
                {(field) => <Input {...field} autoComplete="postal-code" dir="ltr" {...fields.postalCode} />}
              </FormField>
            </Row>
            <FormField id={id('notes')} label={t('address.notes')} error={message(errors.address?.notes)}>
              {(field) => <TextArea {...field} rows={3} {...fields.notes} />}
            </FormField>
          </Fieldset>
        )}
      </Fields>

      <CheckoutSummary quote={quote} placeholder={summaryPlaceholder}>
        <PayButton type="submit" disabled={busy || !canPay || (method !== undefined && !quoteReady)}>
          {busy ? t('submit.paying') : t('submit.pay')}
        </PayButton>
      </CheckoutSummary>
    </Layout>
  )
}
