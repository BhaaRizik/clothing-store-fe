import { useId, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { isApiError } from '@/shared/api/apiError'
import { describeError } from '@/shared/api/errorCopy'
import { ErrorState } from '@/shared/components/ErrorState'
import { LoadingState } from '@/shared/components/LoadingState'
import { RefreshErrorNotice } from '@/shared/components/RefreshErrorNotice'
import { StateMessage } from '@/shared/components/StateMessage'
import { Button } from '@/shared/components/ui/Button'
import { PageTitle } from '@/shared/components/ui/PageTitle'
import { useLanguage } from '@/shared/i18n/useLanguage'
import { CategoryForm } from '../components/CategoryForm'
import { CategoryTable } from '../components/CategoryTable'
import { Muted, Notice, Page, PageHeader, Panel, PanelTitle } from '../components/styles'
import { useAdminCategories } from '../hooks/useAdminCategories'
import { useSetCategoryActive } from '../hooks/useCategoryMutations'
import type { AdminCategory } from '../types/adminCatalog'
import { textIn } from '../utils/localized'

type Editor = { mode: 'create' } | { mode: 'edit'; id: string }

type Outcome =
  | { kind: 'created' }
  | { kind: 'saved' }
  | { kind: 'activated'; name: string }
  | { kind: 'deactivated'; name: string }
  | { kind: 'hasActiveProducts'; name: string }
  | { kind: 'failed'; name: string; error: unknown }

/**
 * Store categories: list, create, edit, activate and deactivate (there is no delete). A category that still has
 * active products cannot be deactivated (409 CATEGORY_HAS_ACTIVE_PRODUCTS); the admin is told to deactivate or move
 * those products first.
 */
export function AdminCategoriesPage() {
  const { t } = useTranslation('adminCatalog')
  const { t: tCommon } = useTranslation('common')
  const { language } = useLanguage()
  const categories = useAdminCategories()
  const setActive = useSetCategoryActive()
  const listTitleId = useId()
  const listTitleRef = useRef<HTMLHeadingElement>(null)
  const returnFocusTo = useRef<HTMLElement | null>(null)
  const [editor, setEditor] = useState<Editor | null>(null)
  const [outcome, setOutcome] = useState<Outcome | null>(null)
  const [changingId, setChangingId] = useState<string | null>(null)

  const openEditor = (next: Editor, trigger: HTMLElement) => {
    returnFocusTo.current = trigger
    setOutcome(null)
    setEditor(next)
  }

  const closeEditor = (result: Outcome | null) => {
    setEditor(null)
    setOutcome(result)
    // The form is gone: focus goes back to the button that opened it (or the list when that button is gone).
    queueMicrotask(() => {
      const target = returnFocusTo.current
      if (target?.isConnected) target.focus()
      else listTitleRef.current?.focus()
    })
  }

  const toggleActive = (category: AdminCategory) => {
    const name = textIn(category.name, language)
    const active = !category.active
    setOutcome(null)
    setChangingId(category.id)
    setActive.mutate(
      { id: category.id, active },
      {
        onSuccess: () => setOutcome({ kind: active ? 'activated' : 'deactivated', name }),
        onError: (error) =>
          setOutcome(
            isApiError(error) && error.status === 409 && error.code === 'CATEGORY_HAS_ACTIVE_PRODUCTS'
              ? { kind: 'hasActiveProducts', name }
              : { kind: 'failed', name, error },
          ),
        onSettled: () => setChangingId(null),
      },
    )
  }

  const editedCategory = editor?.mode === 'edit' ? categories.data?.find((category) => category.id === editor.id) : undefined

  const outcomeMessage = (value: Outcome): string => {
    switch (value.kind) {
      case 'created':
        return t('categories.outcome.created')
      case 'saved':
        return t('categories.outcome.saved')
      case 'activated':
        return t('categories.outcome.activated', { name: value.name })
      case 'deactivated':
        return t('categories.outcome.deactivated', { name: value.name })
      case 'hasActiveProducts':
        return t('categories.outcome.hasActiveProducts', { name: value.name })
      case 'failed':
        return `${t('categories.outcome.statusFailed', { name: value.name })} ${describeError(value.error, tCommon).description}`
    }
  }
  const failed = outcome !== null && (outcome.kind === 'hasActiveProducts' || outcome.kind === 'failed')

  const list = (() => {
    if (categories.isPending) return <LoadingState label={t('categories.loading')} />
    if (categories.isError && !categories.data) {
      return <ErrorState titleAs="h3" title={t('categories.error')} error={categories.error} onRetry={() => void categories.refetch()} />
    }
    if (categories.data.length === 0) {
      return (
        <StateMessage
          titleAs="h3"
          title={t('categories.emptyTitle')}
          description={t('categories.emptyDescription')}
          actions={
            editor === null && (
              <Button onClick={(event) => openEditor({ mode: 'create' }, event.currentTarget)}>{t('categories.new')}</Button>
            )
          }
        />
      )
    }
    return (
      <>
        {categories.isError && <RefreshErrorNotice />}
        <CategoryTable
          categories={categories.data}
          changingId={changingId}
          onEdit={(category, trigger) => openEditor({ mode: 'edit', id: category.id }, trigger)}
          onToggleActive={toggleActive}
        />
      </>
    )
  })()

  return (
    <>
      <title>{tCommon('meta.pageTitle', { page: t('categories.pageTitle') })}</title>
      <Page>
        <PageHeader>
          <PageTitle>{t('categories.title')}</PageTitle>
          {categories.data && categories.data.length > 0 && (
            <Button onClick={(event) => openEditor({ mode: 'create' }, event.currentTarget)}>{t('categories.new')}</Button>
          )}
        </PageHeader>
        <Muted>{t('categories.intro')}</Muted>

        <div role="status">{outcome && !failed && <Notice>{outcomeMessage(outcome)}</Notice>}</div>
        {outcome && failed && (
          <Notice $tone="danger" role="alert">
            {outcomeMessage(outcome)}
          </Notice>
        )}

        {editor?.mode === 'create' && (
          <CategoryForm onSaved={() => closeEditor({ kind: 'created' })} onCancel={() => closeEditor(null)} />
        )}
        {editedCategory && (
          <CategoryForm
            key={editedCategory.id}
            category={editedCategory}
            onSaved={() => closeEditor({ kind: 'saved' })}
            onCancel={() => closeEditor(null)}
          />
        )}

        <Panel aria-labelledby={listTitleId}>
          <PanelTitle id={listTitleId} ref={listTitleRef} tabIndex={-1}>
            {t('categories.listTitle')}
          </PanelTitle>
          {list}
        </Panel>
      </Page>
    </>
  )
}
