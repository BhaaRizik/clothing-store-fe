import { Trans, useTranslation } from 'react-i18next'
import styled from 'styled-components'
import { PageTitle } from '@/shared/components/ui/PageTitle'
import { media } from '@/shared/theme/theme'
import { CategoryHighlights } from '../components/CategoryHighlights'
import { FeaturedProducts } from '../components/FeaturedProducts'
import { PromotionBanners } from '../components/PromotionBanners'

const Page = styled.div`
  display: flex;
  flex-direction: column;
  gap: ${({ theme }) => theme.space.xl};

  ${media.md} {
    gap: ${({ theme }) => theme.space.xxl};
  }
`

const Intro = styled.header`
  display: flex;
  flex-direction: column;
  gap: ${({ theme }) => theme.space.xs};
`

/** The store name stays on one line and keeps its own direction inside Hebrew/Arabic text. */
const StoreName = styled.bdi`
  white-space: nowrap;
`

const Lead = styled.p`
  max-width: 50ch;
  font-size: ${({ theme }) => theme.fontSizes.lg};
  color: ${({ theme }) => theme.colors.textMuted};
`

/** Storefront homepage. Each section loads independently, so one failing request never hides the others. */
export function HomePage() {
  const { t } = useTranslation('home')
  const { t: tCommon } = useTranslation('common')
  return (
    <Page>
      <title>{tCommon('brand.name')}</title>
      <Intro>
        <PageTitle>
          <Trans t={t} i18nKey="title" components={{ brand: <StoreName /> }} />
        </PageTitle>
        <Lead>{t('lead')}</Lead>
      </Intro>
      <PromotionBanners />
      <CategoryHighlights />
      <FeaturedProducts />
    </Page>
  )
}
