'use client';

import ShopNowButton from '@/app/components/ui/ShopNowButton';
import { resolveHomepageSectionActionHref } from '@/app/views/home/utils/homepage-section-link.utils';
import type { HomepageProductSection } from '@repo/shared';
import BestSellersSection from './BestSellersSection';
import CustomProductsSection from './CustomProductsSection';
import DeferredHomeSection from './DeferredHomeSection';
import LatestProductsSection from './LatestProductsSection';
import MostViewedProductsSection from './MostViewedProductsSection';

const FALLBACK_HREFS = {
  MOST_VIEWED: '/search?sort=popularity',
  LATEST_PRODUCTS: '/new-product',
  BEST_SELLERS: '/search?sort=best-selling',
  NONE: undefined,
} as const;

export default function HomepageProductSectionSlot({
  section,
}: {
  section: HomepageProductSection;
}) {
  const actionHref = resolveHomepageSectionActionHref(
    section,
    FALLBACK_HREFS[section.fallback_strategy],
  );
  const content =
    section.fallback_strategy === 'MOST_VIEWED' ? (
      <MostViewedProductsSection section={section} />
    ) : section.fallback_strategy === 'LATEST_PRODUCTS' ? (
      <LatestProductsSection section={section} />
    ) : section.fallback_strategy === 'BEST_SELLERS' ? (
      <BestSellersSection section={section} />
    ) : (
      <CustomProductsSection section={section} />
    );

  return (
    <DeferredHomeSection fallback={<div className="min-h-130" />} className="space-y-8">
      {content}
      {actionHref && <ShopNowButton href={actionHref} />}
    </DeferredHomeSection>
  );
}
