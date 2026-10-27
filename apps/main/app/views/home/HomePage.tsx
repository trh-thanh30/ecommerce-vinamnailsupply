'use client';

import TrustBar from '@/app/components/layout/TrustBar';
import { useStorefrontSetting } from '@/app/hooks/useStorefrontSetting';
import AllCategoriesStrip from '@/app/views/home/components/AllCategoriesStrip';
import CampaignSection from '@/app/views/home/components/CampaignSection';
import DeferredHomeSection from '@/app/views/home/components/DeferredHomeSection';
import HeroBanner from '@/app/views/home/components/HeroBanner';
import { HomeSectionGroup } from '@/app/views/home/components/HomeSection';
import HomepageProductSectionSlot from '@/app/views/home/components/HomepageProductSectionSlot';
import MiniHero from '@/app/views/home/components/MiniHero';
import { resolveHomepageProductSection } from '@/app/views/home/utils/homepage-product-section.utils';
import { isHomepageSectionAvailable } from '@/app/views/home/utils/homepage-section-link.utils';
import type { StorefrontSetting } from '@repo/shared';

// ─── Page ────────────────────────────────────────────────────────────────────
export default function HomePage({
  initialStorefrontSetting,
}: {
  initialStorefrontSetting?: StorefrontSetting;
}) {
  const { data: storefrontSetting } = useStorefrontSetting(initialStorefrontSetting);
  const bestSellersSection = resolveHomepageProductSection(
    storefrontSetting,
    'BEST_SELLERS',
    storefrontSetting?.home_best_sellers_limit ?? 20,
  );
  const latestProductsSection = resolveHomepageProductSection(
    storefrontSetting,
    'LATEST_PRODUCTS',
    storefrontSetting?.home_latest_products_limit ?? 20,
  );
  const mostViewedSection = resolveHomepageProductSection(
    storefrontSetting,
    'MOST_VIEWED',
    storefrontSetting?.home_most_viewed_limit ?? 20,
  );

  const customSections =
    storefrontSetting?.homepage_product_sections
      .filter((section) => section.fallback_strategy === 'NONE')
      .sort((left, right) => left.position - right.position) ?? [];
  const visibleProductSections = [
    mostViewedSection,
    latestProductsSection,
    bestSellersSection,
    ...customSections,
  ]
    .sort((left, right) => left.position - right.position)
    .filter((section) => section.is_active && isHomepageSectionAvailable(section));

  return (
    <main>
      <h1 className="sr-only">Vietnam Nail Supply UK – Professional Nail Products</h1>

      {/* 1 ─ Hero banner */}
      <HeroBanner initialStorefrontSetting={initialStorefrontSetting} />

      <HomeSectionGroup>
        {/* 2 ─ Trust bar */}
        <TrustBar />

        {/* 3 ─ Category shortcuts */}
        <DeferredHomeSection fallback={<div className="min-h-85" />}>
          <AllCategoriesStrip />
        </DeferredHomeSection>

        {/* 4 ─ First configured product section */}
        {visibleProductSections[0] && (
          <HomepageProductSectionSlot section={visibleProductSections[0]} />
        )}

        {/* 5 ─ Campaign promo banners */}
        <DeferredHomeSection fallback={<div className="min-h-55" />}>
          <CampaignSection initialStorefrontSetting={initialStorefrontSetting} />
        </DeferredHomeSection>

        {/* 6 ─ Second configured product section */}
        {visibleProductSections[1] && (
          <HomepageProductSectionSlot section={visibleProductSections[1]} />
        )}

        {/* 7 ─ Mini hero banners */}
        <DeferredHomeSection fallback={<div className="min-h-55" />}>
          <MiniHero initialStorefrontSetting={initialStorefrontSetting} />
        </DeferredHomeSection>

        {/* 8 ─ Remaining configured product sections */}
        {visibleProductSections.slice(2).map((section) => (
          <HomepageProductSectionSlot key={section.id} section={section} />
        ))}
      </HomeSectionGroup>
    </main>
  );
}
