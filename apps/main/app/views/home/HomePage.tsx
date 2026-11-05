'use client';

import { useAuthStore } from '@/app/(shop)/store/useAuthStore';
import TrustBar from '@/app/components/layout/TrustBar';
import { useStorefrontHomepage } from '@/app/hooks/useStorefrontHomepage';
import AllCategoriesStrip from '@/app/views/home/components/AllCategoriesStrip';
import CampaignSection from '@/app/views/home/components/CampaignSection';
import DeferredHomeSection from '@/app/views/home/components/DeferredHomeSection';
import HeroBanner from '@/app/views/home/components/HeroBanner';
import { HomeSectionGroup } from '@/app/views/home/components/HomeSection';
import HomepageProductSectionSlot from '@/app/views/home/components/HomepageProductSectionSlot';
import MiniHero from '@/app/views/home/components/MiniHero';
import WholesaleSalonCta from '@/app/views/home/components/WholesaleSalonCta';
import { shouldHidePublicHomepageProducts } from '@/app/views/home/utils/homepage-pricing.utils';
import type { StorefrontHomepageData } from '@repo/shared';
import { useEffect, useState } from 'react';

// ─── Page ────────────────────────────────────────────────────────────────────
export default function HomePage({
  initialHomepageData,
}: {
  initialHomepageData?: StorefrontHomepageData;
}) {
  const [hasClientMounted, setHasClientMounted] = useState(false);
  const pricingTier = useAuthStore((state) => state.user?.customer_tier ?? 'GUEST');
  const { data: homepageData, isFetching, hasSession } = useStorefrontHomepage(initialHomepageData);
  const storefrontSetting = homepageData?.setting ?? initialHomepageData?.setting;
  const visibleProductSections =
    homepageData?.product_sections ?? initialHomepageData?.product_sections ?? [];
  const isProductSectionLoading = shouldHidePublicHomepageProducts({
    hasClientMounted,
    hasSession,
    pricingTier,
    hasHomepageData: Boolean(homepageData),
    isFetching,
  });

  useEffect(() => {
    setHasClientMounted(true);
  }, []);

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
            section={visibleProductSections[0].section}
            products={isProductSectionLoading ? undefined : visibleProductSections[0].products}
            isLoading={isProductSectionLoading}
            defer={false}
          />
        )}

        {/* 5 ─ Campaign promo banners */}
        <DeferredHomeSection fallback={<div className="min-h-55" />}>
          <CampaignSection initialStorefrontSetting={storefrontSetting} />
        </DeferredHomeSection>

        {/* 6 ─ Second configured product section */}
        {visibleProductSections[1] && (
          <HomepageProductSectionSlot
            section={visibleProductSections[1].section}
            products={isProductSectionLoading ? undefined : visibleProductSections[1].products}
            isLoading={isProductSectionLoading}
          />
        )}

        {/* 8 ─ Mini hero banners */}
        <DeferredHomeSection fallback={<div className="min-h-55" />}>
          <MiniHero initialStorefrontSetting={storefrontSetting} />
        </DeferredHomeSection>

        {/* 9 ─ Remaining configured product sections */}
        {visibleProductSections.slice(2).map(({ section, products }) => (
          <HomepageProductSectionSlot
            key={section.id}
            section={section}
            products={isProductSectionLoading ? undefined : products}
            isLoading={isProductSectionLoading}
          />
        ))}
        {/* 7 ─ Salon wholesale CTA */}
        <WholesaleSalonCta />
      </HomeSectionGroup>
    </main>
  );
}
