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
import { ShoppingBag, Sparkles } from 'lucide-react';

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

      {/* 2 ─ Trust bar */}
      <TrustBar />

      {/* 3 ─ Category shortcuts */}
      <AllCategoriesStrip />

      {/* 4 ─ Best Sellers */}
      <SectionDivider
        title="BEST SELLERS"
        icon={ShoppingBag}
        actionHref="/search?sort=popularity"
        actionLabel="View all"
      />
      {isBestSellersLoading ? (
        <ProductGridSkeleton gridCols={5} />
      ) : (
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <ProductCard products={bestSellers} />
        </div>
      )}

      {/* 5 ─ Campaign promo banners */}
      <div className="mt-8 md:mt-16">
        <CampaignSection initialStorefrontSetting={initialStorefrontSetting} />
      </div>

      {/* 6 ─ Latest Products */}
      <SectionDivider
        title="LATEST PRODUCTS"
        icon={Sparkles}
        actionHref="/new-product"
        actionLabel="View all"
      />
      {isLatestProductsLoading ? (
        <ProductGridSkeleton gridCols={5} />
      ) : (
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 mb-12 md:mb-16">
          <ProductCard products={latestProducts} />
        </div>
      )}

      {/* 7 ─ Mini hero banners */}
      <div className="pb-20">
        <MiniHero initialStorefrontSetting={initialStorefrontSetting} />
      </div>
    </main>
  );
}
