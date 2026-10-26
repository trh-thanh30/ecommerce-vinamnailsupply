'use client';

import ProductCard from '@/app/components/products/ProductCard';
import ProductGridSkeleton from '@/app/components/products/ProductGridSkeleton';
import SectionDivider from '@/app/components/ui/SectionDivider';
import { useProducts } from '@/app/hooks/useProduct';
import type { StorefrontSetting } from '@repo/shared';
import { Sparkles } from 'lucide-react';
import { HomeSection } from './HomeSection';

export default function LatestProductsSection({
  limit,
  title = 'LATEST PRODUCTS',
}: {
  limit: StorefrontSetting['home_latest_products_limit'];
  title?: string;
}) {
  const { data, isLoading } = useProducts({
    limit,
    sort_by: 'created_at',
    sort: 'desc',
  });

  return (
    <HomeSection>
      <SectionDivider
        title={title}
        icon={Sparkles}
        actionHref="/new-product"
        actionLabel="View all"
        spacing="none"
      />
      {isLoading ? (
        <ProductGridSkeleton gridCols={5} className="mb-0!" />
      ) : (
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <ProductCard products={data?.data} />
        </div>
      )}
    </HomeSection>
  );
}
