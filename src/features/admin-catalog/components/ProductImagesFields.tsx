import { useId, useRef } from 'react'
import { useFieldArray, useWatch, type Control, type FieldErrors, type UseFormRegister } from 'react-hook-form'
import { useTranslation } from 'react-i18next'
import styled from 'styled-components'
import { ImageWithFallback } from '@/shared/components/ImageWithFallback'
import { Button } from '@/shared/components/ui/Button'
import { Fieldset, FormField, Input, Legend, Select } from '@/shared/components/ui/FormField'
import { useLanguage } from '@/shared/i18n/useLanguage'
import { media } from '@/shared/theme/theme'
import { useFieldMessage } from '../hooks/useFieldMessage'
import { isAllowedImageUrl } from '../schemas/fieldRules'
import { EMPTY_PRODUCT_IMAGE, type ProductFormInput } from '../schemas/productFormSchema'
import type { LocalizedText } from '../types/adminCatalog'
import { textIn } from '../utils/localized'
import { LocalizedFields } from './LocalizedFields'
import { Actions, FieldGrid, Muted, SubTitle } from './styles'

const List = styled.ol`
  display: flex;
  flex-direction: column;
  gap: ${({ theme }) => theme.space.md};
  margin: 0;
  padding: 0;
  list-style: none;
`

const Item = styled.li`
  display: grid;
  gap: ${({ theme }) => theme.space.md};
  padding: ${({ theme }) => theme.space.md};
  border: 1px solid ${({ theme }) => theme.colors.border};
  border-radius: ${({ theme }) => theme.radii.md};
  background: ${({ theme }) => theme.colors.background};

  ${media.md} {
    grid-template-columns: 8rem minmax(0, 1fr);
    align-items: start;
  }
`

const Fields = styled.div`
  display: flex;
  flex-direction: column;
  gap: ${({ theme }) => theme.space.md};
  min-width: 0;
`

const Preview = styled.div`
  width: 8rem;
`

/** A color the images can be tied to (the product's variant colors). */
export type ImageColorOption = { code: string; name: LocalizedText }

type ProductImagesFieldsProps = {
  control: Control<ProductFormInput>
  register: UseFormRegister<ProductFormInput>
  errors: FieldErrors<ProductFormInput>
  colors: ImageColorOption[]
}

function ImagePreview({ control, index, alt }: { control: Control<ProductFormInput>; index: number; alt: string }) {
  const { t } = useTranslation('adminCatalog')
  const url = useWatch({ control, name: `images.${index}.url` }).trim()
  // Only an address the form accepts is loaded, so typing `javascript:` or another site's http URL loads nothing.
  return (
    <Preview>
      <ImageWithFallback src={isAllowedImageUrl(url) ? url : null} alt={alt} fallbackLabel={t('images.noPreview')} aspectRatio="3 / 4" />
    </Preview>
  )
}

/**
 * The product's images as URL rows (no upload): address, alt text per language and an optional color, so the
 * storefront shows the image with that color's variants. The first image is the product's main image.
 */
export function ProductImagesFields({ control, register, errors, colors }: ProductImagesFieldsProps) {
  const { t } = useTranslation('adminCatalog')
  const { language } = useLanguage()
  const fieldMessage = useFieldMessage()
  const id = useId()
  const addRef = useRef<HTMLButtonElement>(null)
  const { fields, append, remove, move } = useFieldArray({ control, name: 'images' })
  const images = useWatch({ control, name: 'images' })

  return (
    <Fieldset>
      <Legend>{t('images.title')}</Legend>
      <Muted>{t('images.intro')}</Muted>
      {fields.length === 0 && <Muted>{t('images.empty')}</Muted>}
      <List>
        {fields.map((field, index) => {
          const image = images[index]
          const color = image?.color ?? ''
          const knownColor = color === '' || colors.some((option) => option.code === color)
          const altText = image ? textIn(image.alt, language) : ''
          const position = { index: index + 1, total: fields.length }
          return (
            <Item key={field.id} aria-labelledby={`${id}-${index}-title`}>
              <ImagePreview control={control} index={index} alt={altText || t('images.preview', position)} />
              <Fields>
                <SubTitle id={`${id}-${index}-title`}>{index === 0 ? t('images.mainTitle', position) : t('images.itemTitle', position)}</SubTitle>
                <FieldGrid>
                  <FormField
                    id={`${id}-${index}-url`}
                    label={t('images.url', position)}
                    hint={t('form.imageUrlHint')}
                    error={fieldMessage(errors.images?.[index]?.url)}
                  >
                    {(control) => (
                      <Input {...control} {...register(`images.${index}.url`)} type="url" dir="ltr" autoComplete="off" spellCheck={false} />
                    )}
                  </FormField>
                  <FormField id={`${id}-${index}-color`} label={t('images.color', position)} hint={t('images.colorHint')} error={fieldMessage(errors.images?.[index]?.color)}>
                    {(control) => (
                      <Select {...control} {...register(`images.${index}.color`)}>
                        <option value="">{t('images.allColors')}</option>
                        {!knownColor && <option value={color}>{color}</option>}
                        {colors.map((option) => (
                          <option key={option.code} value={option.code}>
                            {textIn(option.name, language) || option.code}
                          </option>
                        ))}
                      </Select>
                    )}
                  </FormField>
                </FieldGrid>
                <LocalizedFields
                  label={t('images.alt', position)}
                  register={(lang) => register(`images.${index}.alt.${lang}`)}
                  error={(lang) => fieldMessage(errors.images?.[index]?.alt?.[lang])}
                />
                <Actions>
                  {index > 0 && (
                    <Button variant="secondary" onClick={() => move(index, index - 1)}>
                      {t('images.moveUp', position)}
                    </Button>
                  )}
                  {index < fields.length - 1 && (
                    <Button variant="secondary" onClick={() => move(index, index + 1)}>
                      {t('images.moveDown', position)}
                    </Button>
                  )}
                  <Button
                    variant="secondary"
                    onClick={() => {
                      remove(index)
                      addRef.current?.focus()
                    }}
                  >
                    {t('images.remove', position)}
                  </Button>
                </Actions>
              </Fields>
            </Item>
          )
        })}
      </List>
      <Actions>
        <Button ref={addRef} variant="secondary" onClick={() => append(EMPTY_PRODUCT_IMAGE)}>
          {t('images.add')}
        </Button>
      </Actions>
    </Fieldset>
  )
}
