'use client';
import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { ChevronRight } from 'lucide-react';

import ProductGallery from '@/app/(shop)/product-category/components/ProductGallery';
import ProductInfo from '@/app/(shop)/product-category/components/ProductInfo';
import AdditionalInfo from '@/app/(shop)/product-category/components/AdditionalInfo';
import StickyAddToBasket from '@/app/(shop)/product-category/components/StickyAddToBasket';
import { useProductBySlug } from '@/app/hooks/useProduct';
import { productApi } from '@/app/api/product.api';
import ProductNotFoundState from '@/app/components/products/ProductNotFoundState';
import { getProductCardPricing } from '@/app/utils/product-pricing';
import type { Product } from '@repo/shared';

import ProductDetailSkeleton from './components/ProductDetailSkeleton';
import { DeferredRelatedProducts, DeferredReviewList } from './components/DeferredProductSections';

type ProductDetailViewProps = {
  initialProduct?: Product;
};

export default function ProductDetailView({ initialProduct }: ProductDetailViewProps) {
  const params = useParams();
  const slug = (params?.slug as string) || '';
  const [quantity, setQuantity] = useState(1);
  const [selectedVariant, setSelectedVariant] = useState<
    | {
        id: string;
        quantity: number;
        display_price?: number;
        display_compare_price?: number | null;
        price?: number;
      }
    | undefined
  >();
  const trackedProductId = useRef<string | null>(null);

  const {
    data: product,
    isLoading,
    error,
  } = useProductBySlug(slug, {
    includeDiscount: true,
    initialData: initialProduct,
  });

  useEffect(() => {
    if (!product?.id || trackedProductId.current === product.id) {
      return;
    }

    trackedProductId.current = product.id;
    void productApi.recordProductView(product.id).catch(() => {
      trackedProductId.current = null;
    });
  }, [product?.id]);

  if (isLoading) {
    return <ProductDetailSkeleton />;
  }

  if (error || !product) {
    return (
      <ProductNotFoundState
        actionHref="/"
        actionLabel="Return to Home"
        className="px-8 py-3 bg-primary-400 text-white font-medium uppercase tracking-widest hover:bg-primary-500/90"
      />
    );
  }

  const galleryPricing = getProductCardPricing(product);
  const discount = galleryPricing.comparePrice
    ? Math.round((1 - galleryPricing.price / Number(galleryPricing.comparePrice)) * 100)
    : undefined;
  const categoryHref = product.category?.slug
    ? `/product-category/${product.category.slug}`
    : '/product-category';

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 lg:py-12 relative">
      {/* Scroll Sentinel for Sticky Bar */}
      <div
        id="top-scroll-sentinel"
        className="absolute top-25 left-0 w-full h-px pointer-events-none invisible"
      />

      {/* Breadcrumbs */}
      <nav className="flex items-center gap-2 text-xs sm:text-sm font-medium uppercase tracking-widest text-zinc-400 mb-8 lg:mb-10 flex-nowrap overflow-hidden">
        <Link href="/" className="hover:text-primary-500 transition-colors shrink-0">
          Home
        </Link>
        <ChevronRight size={10} className="shrink-0" />
        <Link href={categoryHref} className="hover:text-primary-500 transition-colors shrink-0">
          {product.category_name}
        </Link>
        <ChevronRight size={10} className="shrink-0" />
        <span className="text-primary-500 font-medium truncate min-w-0">{product.name}</span>
      </nav>

      <div className="flex flex-col gap-16 lg:gap-24">
        {/* Main Content Area: Gallery & Info (50/50 Split) */}
        <div className="grid min-w-0 grid-cols-1 gap-8 lg:grid-cols-2 lg:gap-12 items-start relative">
          <div className="min-w-0 lg:sticky lg:top-24 z-10">
            <ProductGallery
              images={product.images}
              imagePlaceholders={product.image_placeholders}
              discount={discount}
            />
          </div>

          <div className="min-w-0 lg:pl-4 xl:pl-8 flex flex-col">
            <ProductInfo
              product={product}
              quantity={quantity}
              setQuantity={setQuantity}
              onSelectedVariantChange={setSelectedVariant}
            />
            <hr className="my-6 border border-zinc-100" />
            <AdditionalInfo product={product} />
          </div>
        </div>
      </div>

      {/* Review Section */}
      <DeferredReviewList product={product} />

      {/* Related Products */}
      <DeferredRelatedProducts productId={product.id} />

      {/* Sticky Add to Cart Bar */}
      <StickyAddToBasket
        product={product}
        quantity={quantity}
        setQuantity={setQuantity}
        selectedVariant={selectedVariant}
      />
    </div>
  );
}
