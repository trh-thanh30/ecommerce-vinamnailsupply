import React from 'react';
import ProductCard from '@/app/components/products/ProductCard';
import { useProducts } from '@/app/hooks/useProduct';

export default function NewProductView() {
  const { data: productsData, isLoading } = useProducts({
    limit: 12,
    sort_by: 'created_at',
    sort: 'desc',
  });

  const products = productsData?.data;

  return (
    <div className="bg-[#fff9f3] min-h-screen pb-20">
      {/* Header Section */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-12 pb-8">
        <h1 className="text-2xl md:text-3xl font-black uppercase tracking-widest text-zinc-900 mb-6 flex items-center gap-3">
          NEW NAIL PRODUCTS
        </h1>

        <div className="bg-white border border-gray-400 border-l-4 border-l-color-primary-400 p-8 rounded-r-xl shadow-sm">
          <p className="text-[13px] leading-relaxed text-zinc-600 font-medium max-w-4xl">
            &quot;At Hollywood Nails Supply, we strive to bring you the latest products needed for
            your business to succeed. Where we differ from other online retailers is that we are
            active within the nail tech community due to our presence in a real physical retail
            store in the heart of London.
            <br />
            <br />
            Whether it&apos;s the latest colours from top gel polishes brands such as OPI, Gelish,
            Shellac or the latest improved nail strengthener formula… we listen to the requests of
            our customers.&quot;
          </p>
        </div>
      </div>
      {/* Product Grid */}
      <div className="mt-12">
        {isLoading ? (
          <div className="flex justify-center py-20">
            <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-color-primary-400"></div>
          </div>
        ) : (
          <ProductCard products={products} />
        )}
      </div>
    </div>
  );
}
