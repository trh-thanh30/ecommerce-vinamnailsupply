'use client';

import TrustBar from '@/app/components/layout/TrustBar';
import ProductCard from '@/app/components/products/ProductCard';
import SectionDivider from '@/app/components/ui/SectionDivider';
import ShopNowButton from '@/app/components/ui/ShopNowButton';
import { useProducts } from '@/app/hooks/useProduct';
import { useStorefrontSetting } from '@/app/hooks/useStorefrontSetting';
import AllCategoriesStrip from '@/app/views/home/components/AllCategoriesStrip';
import CampaignSection from '@/app/views/home/components/CampaignSection';
import DeferredHomeSection from '@/app/views/home/components/DeferredHomeSection';
import HeroBanner from '@/app/views/home/components/HeroBanner';
import { HomeSection, HomeSectionGroup } from '@/app/views/home/components/HomeSection';
import LatestProductsSection from '@/app/views/home/components/LatestProductsSection';
import MiniHero from '@/app/views/home/components/MiniHero';
import MostViewedProductsSection from '@/app/views/home/components/MostViewedProductsSection';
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
  const bestSellersLimit = storefrontSetting?.home_best_sellers_limit ?? 20;
  const latestProductsLimit = storefrontSetting?.home_latest_products_limit ?? 20;
  const mostViewedLimit = storefrontSetting?.home_most_viewed_limit ?? 20;

  const { data: bestSellersData, isLoading: isBestSellersLoading } = useProducts({
    limit: bestSellersLimit,
    sort_by: 'sold_count',
    sort: 'desc',
  });

  const bestSellers = bestSellersData?.data;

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
        <DeferredHomeSection fallback={<div className="min-h-130" />} className="space-y-8">
          <MostViewedProductsSection limit={mostViewedLimit} />
          <ShopNowButton href="/search?sort=popularity" />
        </DeferredHomeSection>

        {/* 5 ─ Campaign promo banners */}
        <DeferredHomeSection fallback={<div className="min-h-55" />}>
          <CampaignSection initialStorefrontSetting={initialStorefrontSetting} />
        </DeferredHomeSection>

        {/* 6 ─ Latest Products */}
        <DeferredHomeSection fallback={<div className="min-h-130" />} className="space-y-8">
          <LatestProductsSection limit={latestProductsLimit} />
          <ShopNowButton href="/search?sort=date" />
        </DeferredHomeSection>

        {/* 7 ─ Mini hero banners */}
        <DeferredHomeSection fallback={<div className="min-h-55" />}>
          <MiniHero initialStorefrontSetting={initialStorefrontSetting} />
        </DeferredHomeSection>

        {/* 8 ─ Best Sellers */}
        <HomeSection>
          <SectionDivider
            title="BEST SELLERS"
            icon={ShoppingBag}
            actionHref="/search?sort=best-selling"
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
          <ShopNowButton href="/search?sort=best-selling" />
        </HomeSection>
      </HomeSectionGroup>
    </main>
  );
}
