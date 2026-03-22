'use client';

import ProductCard from '@/app/components/products/ProductCard';
import SectionDivider from '@/app/components/ui/SectionDivider';
import { useProducts } from '@/app/hooks/useProduct';
import CampaignSection from '@/app/views/home/components/CampaignSection';
import HeroBanner from '@/app/views/home/components/HeroBanner';
import MiniHero from '@/app/views/home/components/MiniHero';
import Image from 'next/image';
import { ShoppingBag, Sparkles } from 'lucide-react';

// ─── Feature highlights row ──────────────────────────────────────────────────
const FEATURES = [
  {
    icon: '/icon/expert.svg',
    title: 'Expert Artistry',
    description: 'Precision-engineered brushes for a streak-free, salon-grade finish every time.',
  },
  {
    icon: '/icon/pure.svg',
    title: 'Pure Hygiene',
    description: '12-free non-toxic formulas that prioritize the health of your natural nail bed.',
  },
  {
    icon: '/icon/luxe.svg',
    title: 'Luxe Comfort',
    description: 'Weightless wear and long-lasting shine that feels as good as it looks.',
  },
];

function FeaturesRow() {
  return (
    <div className="w-full ">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="grid grid-cols-1 md:grid-cols-3 divide-y md:divide-y-0 md:divide-x divide-primary-100">
          {FEATURES.map(({ icon, title, description }) => (
            <div
              key={title}
              className="flex flex-col items-center text-center gap-3 px-6 py-4 md:py-2"
            >
              <div className="w-10 h-10 rounded-full bg-color-primary-100 flex items-center justify-center">
                <Image
                  src={icon}
                  alt={title}
                  width={24}
                  height={24}
                  className="w-6 h-6 object-contain"
                />
              </div>
              <div>
                <h3 className="text-sm font-bold tracking-wider uppercase text-primary-500">
                  {title}
                </h3>
                <p className="text-xs text-secondary-900 mt-1 leading-relaxed max-w-55 mx-auto">
                  {description}
                </p>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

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

      {/* 2 ─ Feature highlights */}
      <FeaturesRow />

      {/* 4 ─ Best Sellers */}
      <SectionDivider title="BEST SELLERS" icon={ShoppingBag} />
      {isBestSellersLoading ? (
        <div className="flex justify-center py-20">
          <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-color-primary-400" />
        </div>
      ) : (
        <ProductCard products={bestSellers} />
      )}

      {/* 5 ─ Campaign promo banners */}
      <div className="mt-8 md:mt-16">
        <CampaignSection />
      </div>

      {/* 6 ─ Latest Products */}
      <SectionDivider title="LATEST PRODUCTS" icon={Sparkles} />
      {isLatestProductsLoading ? (
        <div className="flex justify-center py-20">
          <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-color-primary-400" />
        </div>
      ) : (
        <ProductCard products={latestProducts} />
      )}

      {/* 7 ─ Mini hero banners */}
      <div className="pb-20">
        <MiniHero />
      </div>
    </main>
  );
}
