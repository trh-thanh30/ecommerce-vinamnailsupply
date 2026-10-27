'use client';

import ProductCard from '@/app/components/products/ProductCard';
import ProductGridSkeleton from '@/app/components/products/ProductGridSkeleton';
import SectionDivider from '@/app/components/ui/SectionDivider';
import { useHomepageSectionProducts } from '@/app/views/home/hooks/useHomepageSectionProducts';
import type { HomepageProductSection } from '@repo/shared';
import { resolveHomepageSectionActionHref } from '@/app/views/home/utils/homepage-section-link.utils';
import { Sparkles } from 'lucide-react';
import { HomeSection } from './HomeSection';

export default function LatestProductsSection({ section }: { section: HomepageProductSection }) {
  const { data, isLoading } = useHomepageSectionProducts(section, {
    limit: section.product_limit,
    sort_by: 'created_at',
    sort: 'desc',
  });

  return (
    <HomeSection>
      <SectionDivider
        title={section.title}
        icon={Sparkles}
        actionHref={resolveHomepageSectionActionHref(section, '/new-product')}
        actionLabel="View all"
        spacing="none"
      />
      {isLoading ? (
        <ProductGridSkeleton gridCols={5} className="mb-0!" />
      ) : (
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <ProductCard products={data} />
        </div>
      )}
    </HomeSection>
  );
}
