import { useTranslation } from 'react-i18next'
import styled from 'styled-components'
import { ButtonLink } from '@/shared/components/ui/Button'
import { useLocaleFormat } from '@/shared/i18n/useLocaleFormat'

const Nav = styled.nav`
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: ${({ theme }) => theme.space.sm};
`

const Status = styled.p`
  color: ${({ theme }) => theme.colors.textMuted};
`

const Links = styled.div`
  display: flex;
  flex-wrap: wrap;
  gap: ${({ theme }) => theme.space.sm};
`

type PaginationProps = {
  /** One-based. */
  page: number
  pages: number
  /** Link target of a one-based page. */
  hrefOf: (page: number) => string
}

/** Previous/next links and "page x of y"; a link is shown only when that page exists. */
export function Pagination({ page, pages, hrefOf }: PaginationProps) {
  const { t } = useTranslation('adminCatalog')
  const { formatNumber } = useLocaleFormat()
  if (pages <= 1) return null
  return (
    <Nav aria-label={t('pagination.label')}>
      <Status>{t('pagination.pageOf', { page: formatNumber(page), pages: formatNumber(pages) })}</Status>
      <Links>
        {page > 1 && (
          <ButtonLink variant="secondary" to={hrefOf(page - 1)}>
            {t('pagination.previous')}
          </ButtonLink>
        )}
        {page < pages && (
          <ButtonLink variant="secondary" to={hrefOf(page + 1)}>
            {t('pagination.next')}
          </ButtonLink>
        )}
      </Links>
    </Nav>
  )
}
