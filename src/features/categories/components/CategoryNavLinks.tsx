import { useTranslation } from 'react-i18next'
import { NavLink } from 'react-router'
import styled from 'styled-components'
import { departmentLinkStyles, footerLinkStyles } from '@/shared/components/layout/navLinkStyles'
import { useCategories } from '../hooks/useCategories'

const HeaderLink = styled(NavLink)`
  ${departmentLinkStyles}
`

const FooterLink = styled(NavLink)`
  ${footerLinkStyles}
`

const HeaderItem = styled.li`
  flex: none;
`

type CategoryNavLinksProps = {
  /**
   * `header`: the department navigation; falls back to a single "Categories" link while loading, on error and when
   * there are no categories. `footer`: one link per category, nothing until categories are available.
   */
  variant: 'header' | 'footer'
}

/**
 * List items (`<li>`) linking to each active category, in backend order, from `GET /api/v1/categories`. Nothing is
 * hard-coded. Render inside a `<ul>`.
 */
export function CategoryNavLinks({ variant }: CategoryNavLinksProps) {
  const { t } = useTranslation('common')
  const { data: categories = [] } = useCategories()

  if (variant === 'footer') {
    return categories.map((category) => (
      <li key={category.id}>
        <FooterLink to={`/categories/${encodeURIComponent(category.slug)}`}>{category.name}</FooterLink>
      </li>
    ))
  }

  if (categories.length === 0) {
    return (
      <HeaderItem>
        <HeaderLink to="/categories">{t('layout.categories')}</HeaderLink>
      </HeaderItem>
    )
  }

  return categories.map((category) => (
    <HeaderItem key={category.id}>
      <HeaderLink to={`/categories/${encodeURIComponent(category.slug)}`}>{category.name}</HeaderLink>
    </HeaderItem>
  ))
}
