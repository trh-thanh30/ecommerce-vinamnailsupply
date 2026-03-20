'use client';

import ProductCard from '@/app/components/products/ProductCard';
import SectionDivider from '@/app/components/ui/SectionDivider';
import { useProducts } from '@/app/hooks/useProduct';
import CampaignSection from '@/app/views/home/components/CampaignSection';
import HighlightCategory from '@/app/views/home/components/HighlightCategory';
import HeroBanner from '@/app/views/home/components/HeroBanner';
import MiniHero from '@/app/views/home/components/MiniHero';
import { LayoutGrid, ShoppingBag, Sparkles } from 'lucide-react';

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
      <HeroBanner />
      <SectionDivider title="BEST SELLERS" icon={ShoppingBag} />
      {isBestSellersLoading ? (
        <div className="flex justify-center py-20">
          <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-primary-pink"></div>
        </div>
      ) : (
        <ProductCard products={bestSellers} />
      )}

      <SectionDivider title="SHOP BY CATEGORY" icon={LayoutGrid} />
      <HighlightCategory textAlign="center" className="mb-8 md:mb-16" />

      <div className="space-y-8 md:space-y-16 pb-20">
        <CampaignSection />
        <SectionDivider title="LATEST PRODUCTS" icon={Sparkles} />
        {isLatestProductsLoading ? (
          <div className="flex justify-center py-20">
            <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-primary-pink"></div>
          </div>
        ) : (
          <ProductCard products={latestProducts} />
        )}
        <MiniHero />
      </div>
    </main>
  );
}
