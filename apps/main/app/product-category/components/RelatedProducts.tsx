'use client';

import { useMemo } from 'react';
import { RELATED_PRODUCTS } from '../schema/product';
import ProductCard from '../../components/products/ProductCard';
import Link from 'next/link';

export default function RelatedProducts() {
  const mappedProducts = useMemo(() => {
    return RELATED_PRODUCTS.slice(0, 5).map((p) => ({
      id: p.id,
      productName: p.name,
      img: p.img,
      priceNow: p.price,
      originPrice: p.price, // Same as priceNow since no originalPrice in RELATED_PRODUCTS
      category: 'Gel Polish',
      link: `/product/${p.id}`,
    }));
  }, []);

  return (
    <div className="mt-20 py-12 border-t border-zinc-100">
      <div className="flex items-center justify-between mb-10 px-4 sm:px-0">
        <h2 className="text-[16px] md:text-[20px] font-black uppercase tracking-[0.2em] text-zinc-900">
          Related Products
        </h2>
        <Link
          href="/product-category/gel-polish"
          className="text-[10px] font-black uppercase tracking-widest text-zinc-400 hover:text-zinc-900 border-b border-zinc-200 pb-1 transition-colors"
        >
          View All
        </Link>
      </div>

      {/* Negative margins to counter the parent padding, since ProductCard has its own max-w-7xl wrapper */}
      <div className="-mx-4 sm:-mx-6 lg:-mx-8">
        <ProductCard products={mappedProducts} />
      </div>
    </div>
  );
}
