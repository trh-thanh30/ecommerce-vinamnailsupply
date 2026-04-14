'use client';
import React from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { ChevronRight, Loader2 } from 'lucide-react';

import ProductGallery from '@/app/(shop)/product-category/components/ProductGallery';
import ProductInfo from '@/app/(shop)/product-category/components/ProductInfo';
import AdditionalInfo from '@/app/(shop)/product-category/components/AdditionalInfo';
import RelatedProducts from '@/app/(shop)/product-category/components/RelatedProducts';
import StickyAddToBasket from '@/app/(shop)/product-category/components/StickyAddToBasket';
import ReviewList from '@/app/components/reviews/ReviewList';
import { useProductBySlug } from '@/app/hooks/useProduct';

export default function ProductDetailView() {
  const params = useParams();
  const slug = (params?.slug as string) || '';

  const { data: product, isLoading, error } = useProductBySlug(slug);

  if (isLoading) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[60vh] gap-4">
        <Loader2 className="w-12 h-12 animate-spin text-primary-400" />
        <p className="text-sm font-bold uppercase tracking-widest text-zinc-400">
          Loading Product...
        </p>
      </div>
    );
  }

  if (error || !product) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[60vh] gap-4">
        <h2 className="text-2xl font-semibold text-gray-900 uppercase">Product Not Found</h2>
        <p className="text-zinc-500">
          The product you are looking for does not exist or has been removed.
        </p>
        <Link
          href="/"
          className="mt-4 px-8 py-3 bg-primary-400 text-white font-black uppercase tracking-widest hover:bg-primary-500/90 transition-all"
        >
          Return to Home
        </Link>
      </div>
    );
  }

  const discount = product.sale_price
    ? Math.round((1 - Number(product.sale_price) / Number(product.base_price)) * 100)
    : undefined;

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 lg:py-12 relative">
      {/* Scroll Sentinel for Sticky Bar */}
      <div
        id="top-scroll-sentinel"
        className="absolute top-25 left-0 w-full h-px pointer-events-none invisible"
      />

      {/* Breadcrumbs */}
      <nav className="flex items-center gap-2 text-xs sm:text-sm font-semibold uppercase tracking-widest text-zinc-400 mb-8 lg:mb-10 flex-nowrap overflow-hidden">
        <Link href="/" className="hover:text-primary-500 transition-colors shrink-0">
          Home
        </Link>
        <ChevronRight size={10} className="shrink-0" />
        <Link
          href="/product-category/gel-polish"
          className="hover:text-primary-500 transition-colors shrink-0"
        >
          {product.category_name}
        </Link>
        <ChevronRight size={10} className="shrink-0" />
        <span className="text-primary-500 font-semibold truncate min-w-0">{product.name}</span>
      </nav>

      <div className="flex flex-col gap-16 lg:gap-24">
        {/* Main Content Area: Gallery & Info (50/50 Split) */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 lg:gap-12 items-start relative">
          <div className="lg:sticky lg:top-24 z-10">
            <ProductGallery images={product.images} discount={discount} />
          </div>

          <div className="lg:pl-4 xl:pl-8 flex flex-col">
            <ProductInfo product={product} />
            <div className="border-t border-zinc-100 pt-4 lg:pt-8">
              <AdditionalInfo product={product} />
            </div>
          </div>
        </div>
      </div>

      {/* Review Section */}
      <ReviewList productId={product.id} />

      {/* Related Products */}
      <RelatedProducts />

      {/* Sticky Add to Cart Bar */}
      <StickyAddToBasket product={product} />
    </div>
  );
}
