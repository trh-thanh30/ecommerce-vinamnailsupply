'use client';

import ProductCard from '@/app/components/products/ProductCard';
import ProductGridSkeleton from '@/app/components/products/ProductGridSkeleton';
import SectionDivider from '@/app/components/ui/SectionDivider';
import { resolveHomepageSectionActionHref } from '@/app/views/home/utils/homepage-section-link.utils';
import type { HomepageProductSection, Product } from '@repo/shared';
import { Layers3 } from 'lucide-react';
import { HomeSection } from './HomeSection';

export default function CustomProductsSection({
  section,
  products,
  isLoading,
  isPriceLoading,
}: {
  section: HomepageProductSection;
  products?: Product[];
  isLoading: boolean;
  isPriceLoading: boolean;
}) {
  const actionHref = resolveHomepageSectionActionHref(section);

  return (
    <HomeSection>
      <SectionDivider
        title={section.title}
        icon={Layers3}
        actionHref={actionHref}
        actionLabel="View all"
        spacing="none"
      />
      {isLoading ? (
        <ProductGridSkeleton gridCols={5} className="mb-0!" />
      ) : (
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <ProductCard products={products} isPriceLoading={isPriceLoading} />
        </div>
      )}
    </HomeSection>
  );
}
