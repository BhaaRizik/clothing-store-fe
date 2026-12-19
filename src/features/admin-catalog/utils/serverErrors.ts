import type { FieldValues, Path, UseFormSetError } from 'react-hook-form'
import { isApiError } from '@/shared/api/apiError'
import type { ValidationKey } from '../schemas/fieldRules'

/** `images[0].url` (backend) → `images.0.url` (form path). */
export const toFormPath = (field: string): string => field.replace(/\[(\d+)\]/g, '.$1')

type ServerErrorOptions<T extends FieldValues> = {
  setError: UseFormSetError<T>
  /** Form paths the backend's field errors may be shown on; others are reported as unmapped. */
  isField: (path: string) => path is Path<T>
  /** Maps a backend field name to the form's path when they differ (after `[n]` → `.n`). */
  toPath?: (field: string) => string
  /** Error codes (e.g. 409 CATEGORY_SLUG_EXISTS) shown on a field with a translated message. */
  codes?: Partial<Record<string, { field: Path<T>; message: ValidationKey }>>
}

/**
 * Shows a rejected write on the form's fields: a known error code on its field, and a 400 VALIDATION_ERROR's field
 * errors on the matching fields (backend messages are shown as delivered). Returns true when something was shown,
 * so the caller only needs a general message otherwise. The first field shown gets the focus.
 */
export function showServerErrors<T extends FieldValues>(error: unknown, { setError, isField, toPath = (field) => field, codes = {} }: ServerErrorOptions<T>): boolean {
  if (!isApiError(error)) return false
  const known = codes[error.code]
  if (known) {
    setError(known.field, { type: 'server', message: known.message }, { shouldFocus: true })
    return true
  }
  if (error.status !== 400) return false
  const fieldErrors = error.fieldErrors
    .map(({ field, message }) => ({ path: toPath(toFormPath(field)), message }))
    .filter((item): item is { path: Path<T>; message: string } => isField(item.path))
  fieldErrors.forEach(({ path, message }, index) =>
    setError(path, { type: 'server', message }, { shouldFocus: index === 0 }),
  )
  return fieldErrors.length > 0
}
