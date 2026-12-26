import { zodResolver } from '@hookform/resolvers/zod'
import { useId, useState } from 'react'
import { useForm, type Path } from 'react-hook-form'
import { useTranslation } from 'react-i18next'
import { describeError } from '@/shared/api/errorCopy'
import { LoadingState } from '@/shared/components/LoadingState'
import { Button } from '@/shared/components/ui/Button'
import { Fieldset, FormField, Input, Legend, Select } from '@/shared/components/ui/FormField'
import { useLanguage } from '@/shared/i18n/useLanguage'
import { toUpdateProductRequest } from '../api/adminCatalogApi'
import { useAdminCategories } from '../hooks/useAdminCategories'
import { useFieldMessage } from '../hooks/useFieldMessage'
import { useCreateProduct, useUpdateProduct } from '../hooks/useProductMutations'
import {
  EMPTY_PRODUCT_FORM,
  productFormSchema,
  productFormValuesOf,
  type ProductFormInput,
  type ProductFormValues,
} from '../schemas/productFormSchema'
import type { AdminProductDetails } from '../types/adminCatalog'
import { textIn } from '../utils/localized'
import { showServerErrors } from '../utils/serverErrors'
import { LocalizedFields } from './LocalizedFields'
import { ProductImagesFields, type ImageColorOption } from './ProductImagesFields'
import { Actions, CheckboxLabel, FieldGrid, Form, Muted, Notice } from './styles'

const FIELD_PATH =
  /^(?:slug|categoryId|brand|basePrice|salePrice|featured|(?:name|description)\.(?:he|en|ar)|images\.\d+\.(?:url|color|alt\.(?:he|en|ar)))$/

const isField = (path: string): path is Path<ProductFormInput> => FIELD_PATH.test(path)

const SERVER_CODES = {
  PRODUCT_SLUG_EXISTS: { field: 'slug', message: 'slugTaken' },
  CATEGORY_NOT_FOUND: { field: 'categoryId', message: 'categoryMissing' },
  // An active product cannot be moved into an inactive category.
  PRODUCT_NOT_ACTIVATABLE: { field: 'categoryId', message: 'categoryInactiveForActiveProduct' },
} as const

type ProductFormProps = {
  /** Colors an image can be tied to (the product's variant colors). */
  imageColors?: ImageColorOption[]
} & (
  | { product?: undefined; onCreated: (id: string) => void; onSaved?: undefined }
  | { product: AdminProductDetails; onSaved: () => void; onCreated?: undefined }
)

/**
 * Create a product (it starts inactive) or edit one: names and descriptions per language, category, brand, images
 * (URL rows), prices and "featured". The slug can only be chosen when creating. Remount it (with a new key) after a save, so it starts from the saved values; other
 * changes to the product (status, variants) leave unsaved edits alone.
 */
export function ProductForm({ product, onCreated, onSaved, imageColors = [] }: ProductFormProps) {
  const { t } = useTranslation('adminCatalog')
  const { t: tCommon } = useTranslation('common')
  const { language } = useLanguage()
  const fieldMessage = useFieldMessage()
  const categories = useAdminCategories()
  const ids = { slug: useId(), category: useId(), brand: useId(), basePrice: useId(), salePrice: useId() }
  const create = useCreateProduct()
  const update = useUpdateProduct(product?.id ?? '')
  const [failure, setFailure] = useState<unknown>(null)
  const editing = product !== undefined
  const pending = create.isPending || update.isPending

  const {
    register,
    handleSubmit,
    setError,
    control,
    formState: { errors },
  } = useForm<ProductFormInput, unknown, ProductFormValues>({
    resolver: zodResolver(productFormSchema),
    defaultValues: product ? productFormValuesOf(product) : EMPTY_PRODUCT_FORM,
  })

  const onError = (error: unknown) => {
    if (!showServerErrors(error, { setError, isField, codes: SERVER_CODES })) setFailure(error)
  }

  const onSubmit = (values: ProductFormValues) => {
    setFailure(null)
    const body = toUpdateProductRequest(values)
    if (product) {
      update.mutate(body, { onSuccess: () => onSaved(), onError })
    } else {
      create.mutate({ ...body, slug: values.slug }, { onSuccess: (id) => onCreated(id), onError })
    }
  }

  const sortedCategories = [...(categories.data ?? [])].sort((a, b) => a.displayOrder - b.displayOrder)
  const productCategoryKnown = !product || sortedCategories.some((category) => category.id === product.categoryId)

  // The category select is rendered with all of its options at once, so it starts on the product's category.
  if (categories.isPending) return <LoadingState label={t('productForm.categoriesLoading')} />

  return (
    <Form noValidate onSubmit={(event) => void handleSubmit(onSubmit)(event)}>
      <Fieldset>
        <Legend>{t('productForm.basics')}</Legend>
        <FieldGrid>
          <FormField
            id={ids.slug}
            label={t('form.slug')}
            hint={editing ? t('form.slugLocked') : t('form.slugHint')}
            error={fieldMessage(errors.slug)}
          >
            {(control) => (
              <Input {...control} {...register('slug')} type="text" dir="ltr" autoComplete="off" spellCheck={false} readOnly={editing} />
            )}
          </FormField>
          <FormField
            id={ids.category}
            label={t('productForm.category')}
            hint={categories.isError ? t('productForm.categoriesError') : undefined}
            error={fieldMessage(errors.categoryId)}
          >
            {(control) => (
              <Select {...control} {...register('categoryId')}>
                <option value="">{t('productForm.chooseCategory')}</option>
                {!productCategoryKnown && product && <option value={product.categoryId}>{product.categoryId}</option>}
                {sortedCategories.map((category) => (
                  <option key={category.id} value={category.id}>
                    {category.active
                      ? textIn(category.name, language)
                      : t('products.inactiveCategory', { name: textIn(category.name, language) })}
                  </option>
                ))}
              </Select>
            )}
          </FormField>
          <FormField id={ids.brand} label={t('productForm.brand')} hint={t('form.optional')} error={fieldMessage(errors.brand)}>
            {(control) => <Input {...control} {...register('brand')} type="text" dir="auto" autoComplete="off" />}
          </FormField>
        </FieldGrid>
        {categories.isError && (
          <Actions>
            <Button variant="secondary" onClick={() => void categories.refetch()}>
              {t('productForm.reloadCategories')}
            </Button>
          </Actions>
        )}
      </Fieldset>

      <Fieldset>
        <Legend>{t('productForm.texts')}</Legend>
        <LocalizedFields
          label={t('form.name')}
          required
          register={(lang) => register(`name.${lang}`)}
          error={(lang) => fieldMessage(errors.name?.[lang])}
        />
        <LocalizedFields
          label={t('form.description')}
          multiline
          register={(lang) => register(`description.${lang}`)}
          error={(lang) => fieldMessage(errors.description?.[lang])}
        />
      </Fieldset>

      <ProductImagesFields control={control} register={register} errors={errors} colors={imageColors} />

      <Fieldset>
        <Legend>{t('productForm.pricing')}</Legend>
        <Muted>{t('productForm.pricingHint')}</Muted>
        <FieldGrid>
          <FormField id={ids.basePrice} label={t('productForm.basePrice')} error={fieldMessage(errors.basePrice)}>
            {(control) => (
              <Input {...control} {...register('basePrice')} type="text" inputMode="decimal" dir="ltr" autoComplete="off" />
            )}
          </FormField>
          <FormField
            id={ids.salePrice}
            label={t('productForm.salePrice')}
            hint={t('productForm.salePriceHint')}
            error={fieldMessage(errors.salePrice)}
          >
            {(control) => (
              <Input {...control} {...register('salePrice')} type="text" inputMode="decimal" dir="ltr" autoComplete="off" />
            )}
          </FormField>
        </FieldGrid>
        <CheckboxLabel>
          <input type="checkbox" {...register('featured')} />
          {t('productForm.featured')}
        </CheckboxLabel>
      </Fieldset>

      {failure !== null && (
        <Notice $tone="danger" role="alert">
          {`${t('form.saveFailed')} ${describeError(failure, tCommon).description}`}
        </Notice>
      )}

      <Actions>
        <Button type="submit" disabled={pending} aria-busy={pending || undefined}>
          {pending ? t('form.saving') : editing ? t('form.saveChanges') : t('productForm.create')}
        </Button>
      </Actions>
    </Form>
  )
}
