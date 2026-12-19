import { zodResolver } from '@hookform/resolvers/zod'
import { useEffect, useId, useRef, useState } from 'react'
import { useForm, useWatch, type Path } from 'react-hook-form'
import { useTranslation } from 'react-i18next'
import styled from 'styled-components'
import { describeError } from '@/shared/api/errorCopy'
import { Button } from '@/shared/components/ui/Button'
import { FormField, Input, Select } from '@/shared/components/ui/FormField'
import { safeHex } from '@/shared/utils/safeHex'
import { toUpdateVariantRequest } from '../api/adminCatalogApi'
import { useFieldMessage } from '../hooks/useFieldMessage'
import { useCreateVariant, useUpdateVariant } from '../hooks/useVariantMutations'
import {
  ALLOWED_SIZES,
  EMPTY_VARIANT_FORM,
  variantFormSchema,
  variantFormValuesOf,
  type VariantFormInput,
  type VariantFormValues,
} from '../schemas/variantFormSchema'
import type { AdminVariant } from '../types/adminCatalog'
import { showServerErrors } from '../utils/serverErrors'
import { LocalizedFields } from './LocalizedFields'
import { Swatch } from './Swatch'
import { Actions, CheckboxLabel, FieldGrid, Form, Notice, Panel, SubTitle } from './styles'

const HexRow = styled.div`
  display: flex;
  align-items: center;
  gap: ${({ theme }) => theme.space.xs};
`

const FIELD_PATH = /^(?:sku|size|colorCode|hexCode|displayOrder|stockQuantity|active|colorName\.(?:he|en|ar))$/

/** Backend field names of the variant body mapped to the form's. */
const toVariantPath = (path: string) =>
  path.replace(/^color\.code$/, 'colorCode').replace(/^color\.hexCode$/, 'hexCode').replace(/^color\.name\./, 'colorName.')

const isField = (path: string): path is Path<VariantFormInput> => FIELD_PATH.test(path)

const SERVER_CODES = {
  SKU_EXISTS: { field: 'sku', message: 'skuTaken' },
  VARIANT_ALREADY_EXISTS: { field: 'size', message: 'variantExists' },
} as const

type VariantFormProps = {
  productId: string
  /** The variant being edited; a new one is added without it. */
  variant?: AdminVariant
  onSaved: () => void
  onCancel: () => void
}

/**
 * Add a variant (SKU, size, color with its names per language and an optional swatch color, initial stock) or edit
 * one. The backend refuses a second variant with the same size and color (409 VARIANT_ALREADY_EXISTS) and a SKU
 * that is already used (409 SKU_EXISTS); both are shown on their field.
 */
export function VariantForm({ productId, variant, onSaved, onCancel }: VariantFormProps) {
  const { t } = useTranslation('adminCatalog')
  const { t: tCommon } = useTranslation('common')
  const fieldMessage = useFieldMessage()
  const titleRef = useRef<HTMLHeadingElement>(null)
  const titleId = useId()
  const ids = { sku: useId(), size: useId(), colorCode: useId(), hexCode: useId(), displayOrder: useId(), stock: useId() }
  const create = useCreateVariant(productId)
  const update = useUpdateVariant(productId)
  const [failure, setFailure] = useState<unknown>(null)
  const editing = variant !== undefined
  const pending = create.isPending || update.isPending

  const {
    register,
    handleSubmit,
    setError,
    control,
    formState: { errors },
  } = useForm<VariantFormInput, unknown, VariantFormValues>({
    resolver: zodResolver(variantFormSchema),
    defaultValues: variant ? variantFormValuesOf(variant) : EMPTY_VARIANT_FORM,
  })
  const hexCode = useWatch({ control, name: 'hexCode' })
  const sizes: readonly string[] = variant?.size && !(ALLOWED_SIZES as readonly string[]).includes(variant.size) ? [variant.size, ...ALLOWED_SIZES] : ALLOWED_SIZES

  useEffect(() => {
    titleRef.current?.focus()
  }, [])

  const onError = (error: unknown) => {
    const shown = showServerErrors(error, {
      setError,
      isField,
      toPath: toVariantPath,
      codes: SERVER_CODES,
    })
    if (!shown) setFailure(error)
  }

  const onSubmit = (values: VariantFormValues) => {
    setFailure(null)
    const body = toUpdateVariantRequest(values)
    if (variant) {
      update.mutate({ variantId: variant.id, body }, { onSuccess: onSaved, onError })
    } else {
      create.mutate({ ...body, stockQuantity: values.stockQuantity, active: values.active }, { onSuccess: onSaved, onError })
    }
  }

  return (
    <Panel aria-labelledby={titleId}>
      <SubTitle id={titleId} ref={titleRef} tabIndex={-1}>
        {editing ? t('variants.form.editTitle', { sku: variant.sku }) : t('variants.form.addTitle')}
      </SubTitle>
      <Form noValidate onSubmit={(event) => void handleSubmit(onSubmit)(event)}>
        <FieldGrid>
          <FormField id={ids.sku} label={t('variants.sku')} error={fieldMessage(errors.sku)}>
            {(field) => <Input {...field} {...register('sku')} type="text" dir="ltr" autoComplete="off" spellCheck={false} />}
          </FormField>
          <FormField id={ids.size} label={t('variants.size')} error={fieldMessage(errors.size)}>
            {(field) => (
              <Select {...field} {...register('size')}>
                <option value="">{t('variants.oneSize')}</option>
                {sizes.map((size) => (
                  <option key={size} value={size}>
                    {size}
                  </option>
                ))}
              </Select>
            )}
          </FormField>
          <FormField id={ids.colorCode} label={t('variants.colorCode')} hint={t('variants.colorCodeHint')} error={fieldMessage(errors.colorCode)}>
            {(field) => <Input {...field} {...register('colorCode')} type="text" dir="ltr" autoComplete="off" spellCheck={false} />}
          </FormField>
          <FormField id={ids.hexCode} label={t('variants.hexCode')} hint={t('variants.hexCodeHint')} error={fieldMessage(errors.hexCode)}>
            {(field) => (
              <HexRow>
                <Input {...field} {...register('hexCode')} type="text" dir="ltr" autoComplete="off" spellCheck={false} />
                <Swatch hexCode={safeHex(hexCode.trim() || null)} />
              </HexRow>
            )}
          </FormField>
        </FieldGrid>
        <LocalizedFields
          label={t('variants.colorName')}
          required
          register={(language) => register(`colorName.${language}`)}
          error={(language) => fieldMessage(errors.colorName?.[language])}
        />
        <FieldGrid>
          <FormField id={ids.displayOrder} label={t('form.displayOrder')} hint={t('form.displayOrderHint')} error={fieldMessage(errors.displayOrder)}>
            {(field) => <Input {...field} {...register('displayOrder')} type="text" inputMode="numeric" dir="ltr" />}
          </FormField>
          {!editing && (
            <FormField id={ids.stock} label={t('variants.initialStock')} error={fieldMessage(errors.stockQuantity)}>
              {(field) => <Input {...field} {...register('stockQuantity')} type="text" inputMode="numeric" dir="ltr" />}
            </FormField>
          )}
        </FieldGrid>
        {!editing && (
          <CheckboxLabel>
            <input type="checkbox" {...register('active')} />
            {t('variants.form.activeOnCreate')}
          </CheckboxLabel>
        )}

        {failure !== null && (
          <Notice $tone="danger" role="alert">
            {`${t('form.saveFailed')} ${describeError(failure, tCommon).description}`}
          </Notice>
        )}

        <Actions>
          <Button type="submit" disabled={pending} aria-busy={pending || undefined}>
            {pending ? t('form.saving') : editing ? t('form.saveChanges') : t('variants.form.add')}
          </Button>
          <Button variant="secondary" disabled={pending} onClick={onCancel}>
            {t('form.cancel')}
          </Button>
        </Actions>
      </Form>
    </Panel>
  )
}
