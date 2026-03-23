'use client';
import React, { useState } from 'react';
import ProductCard from '@/app/components/products/ProductCard';
import { useProducts } from '@/app/hooks/useProduct';
import { Loader2 } from 'lucide-react';

export default function NewProductView() {
  const [limit, setLimit] = useState(15);
  const {
    data: productsData,
    isLoading,
    isFetching,
  } = useProducts({
    limit,
    sort_by: 'created_at',
    sort: 'desc',
  });

  const products = productsData?.data;
  const totalProducts = productsData?.pagination?.total || 0;
  const hasMore = (products?.length || 0) < totalProducts;

  const handleLoadMore = () => {
    setLimit((prev) => prev + 15);
  };

  return (
    <div className=" min-h-screen pb-20">
      {/* Header Section */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-12 pb-8">
        <h1 className="text-2xl md:text-3xl font-semibold uppercase tracking-widest text-primary-500 mb-4 flex items-center gap-3">
          NEW NAIL PRODUCTS
        </h1>
      </div>
      {/* Product Grid */}

      {isLoading ? (
        <div className="flex justify-center py-20">
          <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-color-primary-400"></div>
        </div>
      ) : (
        <>
          <ProductCard products={products} />

          {hasMore && (
            <div className="flex justify-center mt-12 px-4">
              <button
                onClick={handleLoadMore}
                disabled={isFetching}
                className="group relative flex items-center justify-center gap-3 bg-white border cursor-pointer border-primary-400 text-primary-400 px-12 py-4 rounded-full text-sm font-semibold uppercase tracking-[0.2em] transition-all hover:bg-primary-400 hover:text-white active:scale-95 disabled:opacity-50 disabled:cursor-not-allowed shadow-xl shadow-primary-400/5 hover:shadow-primary-400/20 duration-200 "
              >
                {isFetching ? (
                  <>
                    <Loader2 size={18} className="animate-spin" />
                    <span>Loading...</span>
                  </>
                ) : (
                  <>
                    <span>Load More</span>
                    <div className="w-1.5 h-1.5 rounded-full bg-primary-400 group-hover:bg-white transition-colors" />
                  </>
                )}
              </button>
            </div>
          )}
        </>
      )}
    </div>
  );
}
