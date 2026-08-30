'use client';

import TrustBar from '@/app/components/layout/TrustBar';
import ProductCard from '@/app/components/products/ProductCard';
import SectionDivider from '@/app/components/ui/SectionDivider';
import { useProducts } from '@/app/hooks/useProduct';
import { useStorefrontSetting } from '@/app/hooks/useStorefrontSetting';
import AllCategoriesStrip from '@/app/views/home/components/AllCategoriesStrip';
import CampaignSection from '@/app/views/home/components/CampaignSection';
import HeroBanner from '@/app/views/home/components/HeroBanner';
import MiniHero from '@/app/views/home/components/MiniHero';
import { HomeSection, HomeSectionGroup } from '@/app/views/home/components/HomeSection';
import { ShoppingBag, Sparkles } from 'lucide-react';
import Link from 'next/link';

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

  const { data: bestSellersData, isLoading: isBestSellersLoading } = useProducts({
    limit: bestSellersLimit,
    sort_by: 'view_count',
    sort: 'desc',
  });

  const { data: latestProductsData, isLoading: isLatestProductsLoading } = useProducts({
    limit: latestProductsLimit,
    sort_by: 'created_at',
    sort: 'desc',
  });

  const bestSellers = bestSellersData?.data;
  const latestProducts = latestProductsData?.data;

  return (
    <main>
      <h1 className="sr-only">Vietnam Nail Supply UK – Professional Nail Products</h1>

      {/* 1 ─ Hero banner */}
      <HeroBanner initialStorefrontSetting={initialStorefrontSetting} />

      <HomeSectionGroup>
        {/* 2 ─ Trust bar */}
        <TrustBar />

        {/* 3 ─ Category shortcuts */}
        <AllCategoriesStrip />

        {/* 4 ─ Best Sellers */}
        <HomeSection>
          <SectionDivider
            title="BEST SELLERS"
            icon={ShoppingBag}
            actionHref="/search?sort=popularity"
            actionLabel="View all"
            spacing="none"
          />
          {isBestSellersLoading ? (
            <ProductGridSkeleton gridCols={5} className="!mb-0" />
          ) : (
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
              <ProductCard products={bestSellers} />
            </div>
          )}
          <div className="flex justify-center">
            <Link
              href="/shop"
              className="rounded-full border border-primary-200 px-5 py-2 text-xs font-medium uppercase tracking-[0.2em] text-primary-400 transition-colors hover:border-primary-400 hover:bg-primary-50 hover:text-primary-500"
            >
              Shop now
            </Link>
          </div>
        </HomeSection>

        {/* 5 ─ Campaign promo banners */}
        <CampaignSection initialStorefrontSetting={initialStorefrontSetting} />

        {/* 6 ─ Latest Products */}
        <HomeSection>
          <SectionDivider
            title="LATEST PRODUCTS"
            icon={Sparkles}
            actionHref="/new-product"
            actionLabel="View all"
            spacing="none"
          />
          {isLatestProductsLoading ? (
            <ProductGridSkeleton gridCols={5} className="!mb-0" />
          ) : (
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
              <ProductCard products={latestProducts} />
            </div>
          )}
          <div className="flex justify-center">
            <Link
              href="/shop"
              className="rounded-full border border-primary-200 px-5 py-2 text-xs font-medium uppercase tracking-[0.2em] text-primary-400 transition-colors hover:border-primary-400 hover:bg-primary-50 hover:text-primary-500"
            >
              Shop now
            </Link>
          </div>
        </HomeSection>

        {/* 7 ─ Mini hero banners */}
        <MiniHero initialStorefrontSetting={initialStorefrontSetting} />
      </HomeSectionGroup>
    </main>
  );
}
