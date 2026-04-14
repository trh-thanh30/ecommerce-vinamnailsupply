'use client';

import ProductCard from '@/app/components/products/ProductCard';
import SectionDivider from '@/app/components/ui/SectionDivider';
import { useProducts } from '@/app/hooks/useProduct';
import CampaignSection from '@/app/views/home/components/CampaignSection';
import HeroBanner from '@/app/views/home/components/HeroBanner';
import MiniHero from '@/app/views/home/components/MiniHero';
import TrustBar from '@/app/components/layout/TrustBar';
import { ShoppingBag, Sparkles } from 'lucide-react';

// ─── Page ────────────────────────────────────────────────────────────────────
export default function HomePage() {
  const { data: bestSellersData, isLoading: isBestSellersLoading } = useProducts({
    limit: 10,
    sort_by: 'view_count',
    sort: 'desc',
  });

  const { data: latestProductsData, isLoading: isLatestProductsLoading } = useProducts({
    limit: 10,
    sort_by: 'created_at',
    sort: 'desc',
  });

  const bestSellers = bestSellersData?.data;
  const latestProducts = latestProductsData?.data;

  return (
    <main>
      {/* 1 ─ Hero banner */}
      <HeroBanner />

      {/* 2 ─ Trust bar */}
      <TrustBar />

      {/* 3 ─ Best Sellers */}
      <SectionDivider title="BEST SELLERS" icon={ShoppingBag} />
      {isBestSellersLoading ? (
        <div className="flex justify-center py-20">
          <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-primary-400" />
        </div>
      ) : (
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 mb-12 md:mb-16">
          <ProductCard products={bestSellers} />
        </div>
      )}

      {/* 4 ─ Campaign promo banners */}
      <div className="mt-8 md:mt-16">
        <CampaignSection />
      </div>

      {/* 5 ─ Latest Products */}
      <SectionDivider title="LATEST PRODUCTS" icon={Sparkles} />
      {isLatestProductsLoading ? (
        <div className="flex justify-center py-20">
          <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-primary-400" />
        </div>
      ) : (
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 mb-12 md:mb-16">
          <ProductCard products={latestProducts} />
        </div>
      )}

      {/* 6 ─ Mini hero banners */}
      <div className="pb-20">
        <MiniHero />
      </div>
    </main>
  );
}
