'use client';

import TrustBar from '@/app/components/layout/TrustBar';
import ProductCard from '@/app/components/products/ProductCard';
import SectionDivider from '@/app/components/ui/SectionDivider';
import ShopNowButton from '@/app/components/ui/ShopNowButton';
import { useStorefrontSetting } from '@/app/hooks/useStorefrontSetting';
import AllCategoriesStrip from '@/app/views/home/components/AllCategoriesStrip';
import CampaignSection from '@/app/views/home/components/CampaignSection';
import CustomProductsSection from '@/app/views/home/components/CustomProductsSection';
import DeferredHomeSection from '@/app/views/home/components/DeferredHomeSection';
import HeroBanner from '@/app/views/home/components/HeroBanner';
import { HomeSection, HomeSectionGroup } from '@/app/views/home/components/HomeSection';
import LatestProductsSection from '@/app/views/home/components/LatestProductsSection';
import MiniHero from '@/app/views/home/components/MiniHero';
import MostViewedProductsSection from '@/app/views/home/components/MostViewedProductsSection';
import { resolveHomepageProductSection } from '@/app/views/home/utils/homepage-product-section.utils';
import { useHomepageSectionProducts } from '@/app/views/home/hooks/useHomepageSectionProducts';
import {
  isHomepageSectionAvailable,
  resolveHomepageSectionActionHref,
} from '@/app/views/home/utils/homepage-section-link.utils';
import { ShoppingBag } from 'lucide-react';

import ProductGridSkeleton from '@/app/components/products/ProductGridSkeleton';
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

  const { data: bestSellers, isLoading: isBestSellersLoading } = useHomepageSectionProducts(
    bestSellersSection,
    {
      limit: bestSellersSection.product_limit,
      sort_by: 'sold_count',
      sort: 'desc',
    },
  );
  const mostViewedHref = resolveHomepageSectionActionHref(
    mostViewedSection,
    '/search?sort=popularity',
  );
  const latestProductsHref = resolveHomepageSectionActionHref(
    latestProductsSection,
    '/new-product',
  );
  const bestSellersHref = resolveHomepageSectionActionHref(
    bestSellersSection,
    '/search?sort=best-selling',
  );
  const customSections =
    storefrontSetting?.homepage_product_sections
      .filter((section) => section.fallback_strategy === 'NONE')
      .sort((left, right) => left.position - right.position) ?? [];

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

        {/* 4 ─ Most viewed products */}
        {mostViewedSection.is_active && isHomepageSectionAvailable(mostViewedSection) && (
          <DeferredHomeSection fallback={<div className="min-h-130" />} className="space-y-8">
            <MostViewedProductsSection section={mostViewedSection} />
            {mostViewedHref && <ShopNowButton href={mostViewedHref} />}
          </DeferredHomeSection>
        )}

        {/* 5 ─ Campaign promo banners */}
        <DeferredHomeSection fallback={<div className="min-h-55" />}>
          <CampaignSection initialStorefrontSetting={initialStorefrontSetting} />
        </DeferredHomeSection>

        {/* 6 ─ Latest Products */}
        {latestProductsSection.is_active && isHomepageSectionAvailable(latestProductsSection) && (
          <DeferredHomeSection fallback={<div className="min-h-130" />} className="space-y-8">
            <LatestProductsSection section={latestProductsSection} />
            {latestProductsHref && <ShopNowButton href={latestProductsHref} />}
          </DeferredHomeSection>
        )}

        {/* 7 ─ Mini hero banners */}
        <DeferredHomeSection fallback={<div className="min-h-55" />}>
          <MiniHero initialStorefrontSetting={initialStorefrontSetting} />
        </DeferredHomeSection>

        {/* 8 ─ Best Sellers */}
        {bestSellersSection.is_active && isHomepageSectionAvailable(bestSellersSection) && (
          <HomeSection>
            <SectionDivider
              title={bestSellersSection.title}
              icon={ShoppingBag}
              actionHref={bestSellersHref}
              actionLabel="View all"
              spacing="none"
            />
            {isBestSellersLoading ? (
              <ProductGridSkeleton gridCols={5} className="mb-0!" />
            ) : (
              <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
                <ProductCard products={bestSellers} />
              </div>
            )}
            {bestSellersHref && <ShopNowButton href={bestSellersHref} />}
          </HomeSection>
        )}

        {customSections.map(
          (section) =>
            section.is_active &&
            isHomepageSectionAvailable(section) && (
              <DeferredHomeSection
                key={section.id}
                fallback={<div className="min-h-130" />}
                className="space-y-8"
              >
                <CustomProductsSection section={section} />
              </DeferredHomeSection>
            ),
        )}
      </HomeSectionGroup>
    </main>
  );
}
