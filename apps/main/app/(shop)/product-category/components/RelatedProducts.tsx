'use client';

import ProductCard from '@/app/components/products/ProductCard';

import { useProducts } from '@/app/hooks/useProduct';

export default function RelatedProducts() {
  const { data: productsData, isLoading } = useProducts({
    limit: 5,
    sort_by: 'created_at',
    sort: 'desc',
  });

  const products = productsData?.data;

  if (isLoading) {
    return (
      <div className="flex justify-center py-10">
        <div className="animate-spin rounded-full h-8 w-8 border-t-2 border-b-2 border-color-primary-400"></div>
      </div>
    );
  }

  return (
    <div className="mt-20 py-12 border-t border-zinc-100">
      <div className="flex items-center justify-between mb-10 px-4 sm:px-0">
        <h2 className="text-[16px] md:text-[20px] font-semibold uppercase tracking-[0.2em] text-primary-500">
          Related Products
        </h2>
      </div>

      <div className="-mx-4 sm:-mx-6 lg:-mx-8">
        <ProductCard products={products} />
      </div>
    </div>
  );
}
