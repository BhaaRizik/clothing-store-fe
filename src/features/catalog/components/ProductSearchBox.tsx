import { useId, useState, type FormEvent } from 'react'
import { useTranslation } from 'react-i18next'
import { useLocation, useNavigate } from 'react-router'
import styled from 'styled-components'
import { Input } from '@/shared/components/ui/FormField'
import { VisuallyHidden } from '@/shared/components/ui/VisuallyHidden'
import { PRODUCTS_PATH, productSearchPath, SEARCH_MAX_LENGTH } from '../utils/productSearchPath'

const Form = styled.form`
  display: flex;
  gap: ${({ theme }) => theme.space.xs};
  min-width: 0;
`

const SubmitButton = styled.button`
  flex-shrink: 0;
  min-height: 44px;
  padding: ${({ theme }) => `${theme.space.xs} ${theme.space.md}`};
  border: 1px solid ${({ theme }) => theme.colors.primary};
  border-radius: ${({ theme }) => theme.radii.md};
  background: ${({ theme }) => theme.colors.primary};
  color: ${({ theme }) => theme.colors.onPrimary};
  font: inherit;
  font-weight: ${({ theme }) => theme.fontWeights.medium};
  cursor: pointer;

  &:hover {
    background: ${({ theme }) => theme.colors.primaryHover};
  }
`

/** The search term shown in the box: the current one on the search page, otherwise empty. */
function useCurrentSearchTerm(): string {
  const { pathname, search } = useLocation()
  return pathname === PRODUCTS_PATH ? (new URLSearchParams(search).get('q') ?? '').trim() : ''
}

/** Header search: Enter or the button opens `/products?q=…` (a new search, without filters). */
export function ProductSearchBox({ className }: { className?: string }) {
  const { t } = useTranslation('catalog')
  const navigate = useNavigate()
  const id = useId()
  const current = useCurrentSearchTerm()
  const [draft, setDraft] = useState(current)
  const [shown, setShown] = useState(current)
  // Follow the URL (back/forward, "Clear search", leaving the search page) without an effect.
  if (shown !== current) {
    setShown(current)
    setDraft(current)
  }

  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    void navigate(productSearchPath(draft))
  }

  return (
    <Form role="search" className={className} onSubmit={submit}>
      <VisuallyHidden as="label" htmlFor={id}>
        {t('search.label')}
      </VisuallyHidden>
      <Input
        id={id}
        type="search"
        name="q"
        dir="auto"
        autoComplete="off"
        enterKeyHint="search"
        maxLength={SEARCH_MAX_LENGTH}
        placeholder={t('search.placeholder')}
        value={draft}
        onChange={(event) => setDraft(event.target.value)}
      />
      <SubmitButton type="submit">{t('search.submit')}</SubmitButton>
    </Form>
  )
}
