import { useTranslation } from 'react-i18next'
import styled from 'styled-components'
import { Price } from '@/shared/components/Price'
import { VisuallyHidden } from '@/shared/components/ui/VisuallyHidden'
import { useLocaleFormat } from '@/shared/i18n/useLocaleFormat'
import type { AdminProductSummary } from '../types/adminCatalog'
import { adminProductPath, type ProductLinkState } from '../utils/productListSearch'
import { ActiveBadge } from './ActiveBadge'
import { Badge, Table, TableScroller, TextLink } from './styles'

const NameCell = styled.div`
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: ${({ theme }) => theme.space.xs};
  min-width: 10rem;
`

type ProductTableProps = {
  products: AdminProductSummary[]
  /** The list's `?query`, handed to each product link so the product page can link back to this view. */
  listSearch: string
}

/** Products with category, price, variant and stock totals and status; each name opens the product. */
export function ProductTable({ products, listSearch }: ProductTableProps) {
  const { t } = useTranslation('adminCatalog')
  const { formatNumber } = useLocaleFormat()

  return (
    <TableScroller>
      <Table>
        <caption>
          <VisuallyHidden>{t('products.caption')}</VisuallyHidden>
        </caption>
        <thead>
          <tr>
            <th scope="col">{t('products.columns.name')}</th>
            <th scope="col">{t('products.columns.category')}</th>
            <th scope="col" className="numeric">
              {t('products.columns.price')}
            </th>
            <th scope="col" className="numeric">
              {t('products.columns.variants')}
            </th>
            <th scope="col" className="numeric">
              {t('products.columns.stock')}
            </th>
            <th scope="col">{t('products.columns.status')}</th>
          </tr>
        </thead>
        <tbody>
          {products.map((product) => (
            <tr key={product.id}>
              <th scope="row">
                <NameCell>
                  <TextLink to={adminProductPath(product.id)} state={{ listSearch } satisfies ProductLinkState}>
                    <bdi>{product.name || product.slug}</bdi>
                  </TextLink>
                  {product.featured && <Badge>{t('products.featured')}</Badge>}
                </NameCell>
              </th>
              <td>
                <bdi>{product.categoryName ?? product.categoryId}</bdi>
              </td>
              <td className="numeric">
                <Price price={product.basePrice} salePrice={product.salePrice} />
              </td>
              <td className="numeric">{formatNumber(product.variantCount)}</td>
              <td className="numeric">{formatNumber(product.totalStock)}</td>
              <td>
                <ActiveBadge active={product.active} />
              </td>
            </tr>
          ))}
        </tbody>
      </Table>
    </TableScroller>
  )
}
