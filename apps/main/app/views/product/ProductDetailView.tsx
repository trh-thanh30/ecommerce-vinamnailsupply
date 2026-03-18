'use client';

import React from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { ChevronRight } from 'lucide-react';

import ProductGallery from '@/app/product-category/components/ProductGallery';
import ProductInfo from '@/app/product-category/components/ProductInfo';
import AdditionalInfo from '@/app/product-category/components/AdditionalInfo';
import RelatedProducts from '@/app/product-category/components/RelatedProducts';
import StickyAddToBasket from '@/app/product-category/components/StickyAddToBasket';
import { MOCK_PRODUCT } from '@/app/product-category/schema/product';

export default function ProductDetailView() {
  const params = useParams();
  const slug = (params?.slug as string) || '';

  // In a real app, we would fetch the product based on the slug
  // For now, we use MOCK_PRODUCT but override ID to make it dynamic
  const product = {
    ...MOCK_PRODUCT,
    id: slug || MOCK_PRODUCT.id,
    name: slug ? `${MOCK_PRODUCT.name}` : MOCK_PRODUCT.name,
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 lg:py-12 relative">
      {/* Scroll Sentinel for Sticky Bar */}
      <div
        id="top-scroll-sentinel"
        className="absolute top-[100px] left-0 w-full h-px pointer-events-none invisible"
      />

      {/* Breadcrumbs */}
      <nav className="flex items-center gap-2 text-[10px] font-bold uppercase tracking-widest text-zinc-400 mb-8 lg:mb-12">
        <Link href="/" className="hover:text-zinc-900 transition-colors">
          Home
        </Link>
        <ChevronRight size={10} />
        <Link href="/product-category/gel-polish" className="hover:text-zinc-900 transition-colors">
          Gel Polish
        </Link>
        <ChevronRight size={10} />
        <span className="text-zinc-900 font-black">{product.name}</span>
      </nav>

      <div className="flex flex-col gap-16 lg:gap-24">
        {/* Main Content Area: Gallery & Info (50/50 Split) */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 lg:gap-12 items-start relative">
          <div className="lg:sticky lg:top-24 z-10">
            <ProductGallery images={product.images} discount={product.discount} />
          </div>

          <div className="lg:pl-4 xl:pl-8 flex flex-col">
            <ProductInfo product={product} />
          </div>
        </div>

        {/* Additional Information (Full Width) */}
        <div className="border-t border-zinc-100 pt-12 lg:pt-16">
          <AdditionalInfo product={product} />
        </div>
      </div>

      <div className="mt-16 lg:mt-24 border-t border-zinc-100 pt-12 lg:pt-16">
        <RelatedProducts />
      </div>

      {/* Sticky Add to Cart Bar */}
      <StickyAddToBasket product={product} />
    </div>
  );
}
