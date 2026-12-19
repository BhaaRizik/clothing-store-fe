import { zodResolver } from '@hookform/resolvers/zod'
import { useEffect, useId, useRef, useState } from 'react'
import { useForm, type Path } from 'react-hook-form'
import { useTranslation } from 'react-i18next'
import { describeError } from '@/shared/api/errorCopy'
import { Button } from '@/shared/components/ui/Button'
import { FormField, Input } from '@/shared/components/ui/FormField'
import { useFieldMessage } from '../hooks/useFieldMessage'
import { useCreateCategory, useUpdateCategory } from '../hooks/useCategoryMutations'
import {
  categoryFormSchema,
  categoryFormValuesOf,
  EMPTY_CATEGORY_FORM,
  type CategoryFormInput,
  type CategoryFormValues,
} from '../schemas/categoryFormSchema'
import type { AdminCategory } from '../types/adminCatalog'
import { nonEmptyLanguages } from '../utils/localized'
import { showServerErrors } from '../utils/serverErrors'
import { LocalizedFields } from './LocalizedFields'
import { Actions, CheckboxLabel, FieldGrid, Form, Notice, Panel, PanelTitle } from './styles'

const FIELDS = new Set([
  'slug',
  'name.he',
  'name.en',
  'name.ar',
  'description.he',
  'description.en',
  'description.ar',
  'imageUrl',
  'displayOrder',
  'active',
])

const isField = (path: string): path is Path<CategoryFormInput> => FIELDS.has(path)

type CategoryFormProps = {
  /** The category being edited; a new one is created without it. */
  category?: AdminCategory
  onSaved: () => void
  onCancel: () => void
}

/** Create or edit a category. The panel's heading gets the focus when it opens. */
export function CategoryForm({ category, onSaved, onCancel }: CategoryFormProps) {
  const { t } = useTranslation('adminCatalog')
  const { t: tCommon } = useTranslation('common')
  const fieldMessage = useFieldMessage()
  const titleId = useId()
  const ids = { slug: useId(), imageUrl: useId(), displayOrder: useId() }
  const titleRef = useRef<HTMLHeadingElement>(null)
  const create = useCreateCategory()
  const update = useUpdateCategory()
  const [failure, setFailure] = useState<unknown>(null)
  const editing = category !== undefined
  const pending = create.isPending || update.isPending

  const {
    register,
    handleSubmit,
    setError,
    formState: { errors },
  } = useForm<CategoryFormInput, unknown, CategoryFormValues>({
    resolver: zodResolver(categoryFormSchema),
    defaultValues: category ? categoryFormValuesOf(category) : EMPTY_CATEGORY_FORM,
  })

  useEffect(() => {
    titleRef.current?.focus()
  }, [])

  const onSubmit = (values: CategoryFormValues) => {
    setFailure(null)
    const common = {
      name: values.name,
      description: nonEmptyLanguages(values.description),
      imageUrl: values.imageUrl || null,
      displayOrder: values.displayOrder,
    }
    const onError = (error: unknown) => {
      const shown = showServerErrors(error, {
        setError,
        isField,
        codes: { CATEGORY_SLUG_EXISTS: { field: 'slug', message: 'slugTaken' } },
      })
      if (!shown) setFailure(error)
    }
    if (category) {
      update.mutate({ id: category.id, body: common }, { onSuccess: onSaved, onError })
    } else {
      create.mutate({ ...common, slug: values.slug, active: values.active }, { onSuccess: onSaved, onError })
    }
  }

  return (
    <Panel aria-labelledby={titleId}>
      <PanelTitle id={titleId} ref={titleRef} tabIndex={-1}>
        {editing ? t('categories.form.editTitle', { slug: category.slug }) : t('categories.form.createTitle')}
      </PanelTitle>
      <Form noValidate onSubmit={(event) => void handleSubmit(onSubmit)(event)}>
        <FieldGrid>
          <FormField
            id={ids.slug}
            label={t('form.slug')}
            hint={editing ? t('form.slugLocked') : t('form.slugHint')}
            error={fieldMessage(errors.slug)}
          >
            {(control) => (
              <Input
                {...control}
                {...register('slug')}
                type="text"
                dir="ltr"
                autoComplete="off"
                spellCheck={false}
                readOnly={editing}
              />
            )}
          </FormField>
          <FormField id={ids.displayOrder} label={t('form.displayOrder')} hint={t('form.displayOrderHint')} error={fieldMessage(errors.displayOrder)}>
            {(control) => <Input {...control} {...register('displayOrder')} type="text" inputMode="numeric" dir="ltr" />}
          </FormField>
        </FieldGrid>

        <LocalizedFields
          label={t('form.name')}
          required
          register={(language) => register(`name.${language}`)}
          error={(language) => fieldMessage(errors.name?.[language])}
        />
        <LocalizedFields
          label={t('form.description')}
          multiline
          register={(language) => register(`description.${language}`)}
          error={(language) => fieldMessage(errors.description?.[language])}
        />

        <FormField id={ids.imageUrl} label={t('form.imageUrl')} hint={t('form.imageUrlHint')} error={fieldMessage(errors.imageUrl)}>
          {(control) => <Input {...control} {...register('imageUrl')} type="url" dir="ltr" autoComplete="off" spellCheck={false} />}
        </FormField>

        {!editing && (
          <CheckboxLabel>
            <input type="checkbox" {...register('active')} />
            {t('categories.form.activeOnCreate')}
          </CheckboxLabel>
        )}

        {failure !== null && (
          <Notice $tone="danger" role="alert">
            {`${t('form.saveFailed')} ${describeError(failure, tCommon).description}`}
          </Notice>
        )}

        <Actions>
          <Button type="submit" disabled={pending} aria-busy={pending || undefined}>
            {pending ? t('form.saving') : editing ? t('form.saveChanges') : t('categories.form.create')}
          </Button>
          <Button variant="secondary" disabled={pending} onClick={onCancel}>
            {t('form.cancel')}
          </Button>
        </Actions>
      </Form>
    </Panel>
  )
}
