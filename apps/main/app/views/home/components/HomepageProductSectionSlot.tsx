'use client';

import ShopNowButton from '@/app/components/ui/ShopNowButton';
import { resolveHomepageSectionActionHref } from '@/app/views/home/utils/homepage-section-link.utils';
import type { HomepageProductSection, Product } from '@repo/shared';
import BestSellersSection from './BestSellersSection';
import CustomProductsSection from './CustomProductsSection';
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
  products,
  isLoading,
  isPriceLoading,
}: {
  section: HomepageProductSection;
  products?: Product[];
  isLoading: boolean;
  isPriceLoading: boolean;
}) {
  const actionHref = resolveHomepageSectionActionHref(
    section,
    FALLBACK_HREFS[section.fallback_strategy],
  );
  const content =
    section.fallback_strategy === 'MOST_VIEWED' ? (
      <MostViewedProductsSection
        section={section}
        products={products}
        isLoading={isLoading}
        isPriceLoading={isPriceLoading}
      />
    ) : section.fallback_strategy === 'LATEST_PRODUCTS' ? (
      <LatestProductsSection
        section={section}
        products={products}
        isLoading={isLoading}
        isPriceLoading={isPriceLoading}
      />
    ) : section.fallback_strategy === 'BEST_SELLERS' ? (
      <BestSellersSection
        section={section}
        products={products}
        isLoading={isLoading}
        isPriceLoading={isPriceLoading}
      />
    ) : (
      <CustomProductsSection
        section={section}
        products={products}
        isLoading={isLoading}
        isPriceLoading={isPriceLoading}
      />
    );

  return (
    <div className="space-y-8">
      {content}
      {actionHref && <ShopNowButton href={actionHref} />}
    </div>
  );
}
