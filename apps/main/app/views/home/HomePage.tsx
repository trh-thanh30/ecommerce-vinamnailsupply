'use client';

import TrustBar from '@/app/components/layout/TrustBar';
import { useStorefrontHomepage } from '@/app/hooks/useStorefrontHomepage';
import AllCategoriesStrip from '@/app/views/home/components/AllCategoriesStrip';
import CampaignSection from '@/app/views/home/components/CampaignSection';
import DeferredHomeSection from '@/app/views/home/components/DeferredHomeSection';
import HeroBanner from '@/app/views/home/components/HeroBanner';
import { HomeSectionGroup } from '@/app/views/home/components/HomeSection';
import HomepageProductSectionSlot from '@/app/views/home/components/HomepageProductSectionSlot';
import MiniHero from '@/app/views/home/components/MiniHero';
import { resolveHomepageProductSection } from '@/app/views/home/utils/homepage-product-section.utils';
import { isHomepageSectionAvailable } from '@/app/views/home/utils/homepage-section-link.utils';
import type { StorefrontHomepageData } from '@repo/shared';

// ─── Page ────────────────────────────────────────────────────────────────────
export default function HomePage({
  initialHomepageData,
}: {
  initialHomepageData?: StorefrontHomepageData;
}) {
  const { data: homepageData, isFetching } = useStorefrontHomepage(initialHomepageData);
  const storefrontSetting = homepageData?.setting;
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
  const productsBySectionId = new Map(
    homepageData?.product_sections.map(({ section, products }) => [section.id, products]) ?? [],
  );

  return (
    <main>
      <h1 className="sr-only">Vietnam Nail Supply UK – Professional Nail Products</h1>

      {/* 1 ─ Hero banner */}
      <HeroBanner initialStorefrontSetting={storefrontSetting} />

      <HomeSectionGroup>
        {/* 2 ─ Trust bar */}
        <TrustBar />

        {/* 3 ─ Category shortcuts */}
        <DeferredHomeSection fallback={<div className="min-h-85" />}>
          <AllCategoriesStrip />
        </DeferredHomeSection>

        {/* 4 ─ First configured product section */}
        {visibleProductSections[0] && (
          <HomepageProductSectionSlot
            section={visibleProductSections[0]}
            products={productsBySectionId.get(visibleProductSections[0].id)}
            isLoading={isFetching && !productsBySectionId.has(visibleProductSections[0].id)}
          />
        )}

        {/* 5 ─ Campaign promo banners */}
        <DeferredHomeSection fallback={<div className="min-h-55" />}>
          <CampaignSection initialStorefrontSetting={storefrontSetting} />
        </DeferredHomeSection>

        {/* 6 ─ Second configured product section */}
        {visibleProductSections[1] && (
          <HomepageProductSectionSlot
            section={visibleProductSections[1]}
            products={productsBySectionId.get(visibleProductSections[1].id)}
            isLoading={isFetching && !productsBySectionId.has(visibleProductSections[1].id)}
          />
        )}

        {/* 7 ─ Mini hero banners */}
        <DeferredHomeSection fallback={<div className="min-h-55" />}>
          <MiniHero initialStorefrontSetting={storefrontSetting} />
        </DeferredHomeSection>

        {/* 8 ─ Remaining configured product sections */}
        {visibleProductSections.slice(2).map((section) => (
          <HomepageProductSectionSlot
            key={section.id}
            section={section}
            products={productsBySectionId.get(section.id)}
            isLoading={isFetching && !productsBySectionId.has(section.id)}
          />
        ))}
      </HomeSectionGroup>
    </main>
  );
}
