'use client';

import FallbackImage, { getImageSrc } from '@/app/components/ui/FallbackImage';
import SaleBtn from '@/app/components/ui/SaleBtn';
import { useMediaQuery } from '@/app/hooks/useMediaQuery';
import { useProductMetricsSettings } from '@/app/providers/StorefrontSettingsProvider';
import { cn } from '@/lib/utils';
import { Eye } from 'lucide-react';
import dynamic from 'next/dynamic';
import Image from 'next/image';
import { useEffect, useState } from 'react';
import AddToBasketButton from './AddToBasketButton';
import { ControlledAddToWishlistButton } from './AddToWishlistButton';
import ProductCardMeta from './ProductCardMeta';
import ProductLink from './ProductLink';

import { useWishlist } from '@/app/hooks/useWishlist';
import { resolveProductPricePresentation } from '@/app/utils/product-price-presentation';
import { getProductCardPricing } from '@/app/utils/product-pricing';
import { hasProductVat } from '@/app/utils/product-tax';
import { formatPrice } from '@/lib/utils';
import { type Product } from '@repo/shared';
import { Skeleton } from '@repo/ui/skeleton';

export type ProductCardVariant = 'default' | 'simple' | 'new' | 'list';

export interface ProductCardItemProps {
  product: Product;
  variant?: ProductCardVariant;
  className?: string;
  enableHoverImage?: boolean;
  isPriceLoading?: boolean;
}

const PRODUCT_CARD_IMAGE_SIZES =
  '(max-width: 767px) calc(50vw - 1.5rem), (max-width: 1023px) 33vw, (max-width: 1279px) 25vw, 20vw';
const PRODUCT_LIST_IMAGE_SIZES = '(max-width: 767px) 100vw, 24rem';

const PreviewProduct = dynamic(() => import('@/app/components/ui/PreviewProduct'), { ssr: false });
const ProductInfo = dynamic(() => import('@/app/(shop)/product-category/components/ProductInfo'), {
  ssr: false,
});

type ProductCardItemContentProps = ProductCardItemProps & {
  wishlistController: ReturnType<typeof useWishlist>;
};

function ProductCardItemContent({
  product,
  variant = 'default',
  className = '',
  enableHoverImage = true,
  isPriceLoading = false,
  wishlistController,
}: ProductCardItemContentProps) {
  const { show_product_views, show_products_sold } = useProductMetricsSettings();
  const { id, images, slug, name, category_name, is_featured } = product;
  const { items: wishlistItems, isInWishlist } = wishlistController;

  const [isPreviewOpen, setIsPreviewOpen] = useState(false);

  const img = getImageSrc(images?.[0]);
  const [imgSrcHover, setImgSrcHover] = useState(images?.[1] || null);

  useEffect(() => {
    setImgSrcHover(images?.[1] || null);
  }, [images]);

  const handleHoverImageError = () => {
    setImgSrcHover(null);
  };

  const link = `/product/${slug}`;
  const {
    price: priceNow,
    comparePrice,
    priceTier,
    variantId,
    isVariantPrice,
    availableQuantity,
  } = getProductCardPricing(product);
  const isOutOfStock = availableQuantity <= 0;
  const originPrice = Number(comparePrice ?? 0);
  const showVatLabel = hasProductVat(product);
  const isNew = is_featured; // Mapping is_featured to isNew as a placeholder if needed
  const { badgeText, hasComparePrice } = resolveProductPricePresentation({
    price: priceNow,
    comparePrice,
    priceTier,
    isNew,
  });
  const visibleBadgeText = isPriceLoading ? null : badgeText;
  const isWishlisted =
    product.is_wishlist ||
    isInWishlist(id, variantId) ||
    wishlistItems.some((item) => item.product_id === id);
  const wishlistButtonClass = cn(
    'absolute top-2 right-2 z-10 opacity-100 transition-all duration-300',
    isWishlisted
      ? 'md:opacity-100 md:scale-100'
      : 'md:opacity-0 md:group-hover:opacity-100 md:scale-90 md:group-hover:scale-100',
  );

  if (variant === 'list') {
    return (
      <div
        className={cn(
          'group flex w-full flex-col items-center border-b border-zinc-100 bg-transparent py-10 transition-all duration-300 hover:border-primary-200 hover:bg-primary-50/20 hover:shadow-sm md:flex-row md:items-start md:py-14 last:border-0',
          className,
        )}
      >
        <div className="relative w-full md:w-80 lg:w-96 aspect-square shrink-0 overflow-hidden bg-[#fff9f3] mb-6 md:mb-0 border border-zinc-100 mx-auto md:mx-0">
          <ProductLink href={link} className="block w-full h-full">
            <FallbackImage
              src={img}
              alt={name}
              fill
              sizes={PRODUCT_LIST_IMAGE_SIZES}
              className="object-cover group-hover:scale-105 transition-transform duration-700 ease-in-out"
            />
            {enableHoverImage && imgSrcHover && (
              <Image
                src={imgSrcHover}
                alt={`${name} - view 2`}
                fill
                sizes={PRODUCT_LIST_IMAGE_SIZES}
                className="absolute inset-0 scale-110 object-cover opacity-0 transition-all duration-700 ease-in-out group-hover:scale-100 group-hover:opacity-100"
                onError={handleHoverImageError}
              />
            )}
          </ProductLink>
          <div className={wishlistButtonClass}>
            <ControlledAddToWishlistButton
              product={{ id, variant_id: variantId, name, price: priceNow, image: img }}
              variant="minimal"
              controller={wishlistController}
              className="rounded-full bg-white/90 text-primary-500 shadow-md backdrop-blur-sm transition-all duration-300 hover:bg-primary-400 hover:text-white"
            />
          </div>
          <button
            type="button"
            onClick={(event) => {
              event.preventDefault();
              event.stopPropagation();
              setIsPreviewOpen(true);
            }}
            className="absolute bottom-4 left-1/2 z-30 hidden -translate-x-1/2 translate-y-4 items-center gap-3 whitespace-nowrap rounded-full bg-white px-10 py-2.5 text-[10px] font-medium uppercase tracking-widest text-gray-600 opacity-0 shadow-xl transition-all duration-500 group-hover:translate-y-0 group-hover:opacity-100 hover:bg-primary-400 hover:text-white md:flex md:text-xs"
          >
            <Eye size={14} />
            Quick View
          </button>
          {visibleBadgeText && (
            <SaleBtn text={visibleBadgeText} className="relative! top-0! left-0!" />
          )}
        </div>

        <div className="flex-1 md:pl-12 w-full">
          <ProductInfo product={product} layout="list" />
        </div>

        {isPreviewOpen && (
          <PreviewProduct
            isOpen={isPreviewOpen}
            onClose={() => setIsPreviewOpen(false)}
            slug={product.slug}
          />
        )}
      </div>
    );
  }

  if (variant === 'new') {
    return (
      <div
        className={`group bg-white border border-gray-100 rounded-xl overflow-hidden hover:shadow-lg transition-all duration-300 flex flex-col h-full relative ${className}`}
      >
        {visibleBadgeText && <SaleBtn text={visibleBadgeText} />}

        {/* Wishlist Button - always visible when already wishlisted */}
        <div className={wishlistButtonClass}>
          <ControlledAddToWishlistButton
            product={{ id, variant_id: variantId, name: name, price: priceNow, image: img }}
            variant="minimal"
            controller={wishlistController}
            className="bg-white/90 backdrop-blur-sm rounded-full shadow-md text-primary-500 hover:bg-primary-500 hover:text-white transition-all duration-300"
          />
        </div>

        <div className="relative block overflow-hidden aspect-square bg-zinc-50">
          <ProductLink href={link} className="block w-full h-full group">
            <FallbackImage
              src={img}
              alt={name}
              fill
              sizes={PRODUCT_CARD_IMAGE_SIZES}
              className="object-cover transition-all duration-500 group-hover:scale-105"
            />
            {enableHoverImage && imgSrcHover && (
              <Image
                src={imgSrcHover}
                alt={`${name} hover`}
                fill
                sizes={PRODUCT_CARD_IMAGE_SIZES}
                className="absolute inset-0 object-cover opacity-0 transition-all duration-500 group-hover:opacity-100 scale-110 group-hover:scale-100"
                onError={handleHoverImageError}
              />
            )}
          </ProductLink>
        </div>
        <div className="p-3 flex flex-col grow text-center">
          <span className="mb-1 block h-4 truncate text-[10px] font-medium uppercase tracking-widest text-primary-400 transition-colors duration-300">
            {category_name}
          </span>
          <ProductLink href={link} className="block mb-1">
            <h3 className="line-clamp-2 h-8 overflow-hidden text-xs font-medium uppercase leading-4 tracking-tight text-zinc-800 transition-colors duration-300 group-hover:text-primary-500">
              {name}
            </h3>
          </ProductLink>
          <ProductCardMeta
            viewCount={product.view_count}
            soldCount={product.sold_count}
            showViews={show_product_views}
            showSold={show_products_sold}
            compact
          />
          <div className="mt-auto">
            <div className="mb-2 flex min-h-7 flex-wrap items-center justify-center gap-x-1.5 gap-y-0.5 overflow-hidden px-1">
              {isPriceLoading ? (
                <Skeleton className="h-6 w-24 rounded-none" />
              ) : (
                <>
                  {isVariantPrice && (
                    <span className="shrink-0 text-[9px] font-medium uppercase tracking-wider text-zinc-400">
                      From
                    </span>
                  )}
                  <span className="min-w-0 truncate text-xl font-medium leading-none text-zinc-900">
                    £{formatPrice(priceNow)}
                  </span>
                  {showVatLabel && (
                    <span className="shrink-0 text-[9px] font-medium uppercase text-zinc-400">
                      inc. VAT
                    </span>
                  )}
                </>
              )}
            </div>
            {/* Desktop Button */}
            <AddToBasketButton
              product={{ id, variant_id: variantId, name: name, price: priceNow, image: img }}
              variant="outline"
              disabled={isOutOfStock || isPriceLoading}
              className="hidden md:flex w-full py-2 text-[11px]"
            />
            {/* Mobile Button */}
            <AddToBasketButton
              product={{ id, variant_id: variantId, name: name, price: priceNow, image: img }}
              variant="solid"
              disabled={isOutOfStock || isPriceLoading}
              className="md:hidden w-full h-11 text-[11px] font-medium"
            />
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className={`flex flex-col h-full w-full ${className}`}>
      <div className="group bg-white rounded-none  transition-all duration-500 flex flex-col grow relative shadow-sm shadow-primary-50 border border-primary-100 overflow-hidden text-center">
        {visibleBadgeText && <SaleBtn text={visibleBadgeText} />}

        <div className="relative w-full aspect-square shrink-0 overflow-hidden bg-white border-b border-b-primary-100 mb-6 md:mb-0 mx-auto">
          <ProductLink href={link} className="block w-full h-full">
            <FallbackImage
              src={img}
              alt={name}
              fill
              sizes={PRODUCT_CARD_IMAGE_SIZES}
              className="object-cover transition-all duration-700 ease-in-out group-hover:scale-105"
            />
            {enableHoverImage && imgSrcHover && (
              <Image
                src={imgSrcHover}
                alt={`${name} - view 2`}
                fill
                sizes={PRODUCT_CARD_IMAGE_SIZES}
                className="absolute inset-0 object-cover opacity-0 transition-all duration-700 ease-in-out group-hover:opacity-100 scale-110 group-hover:scale-100"
                onError={handleHoverImageError}
              />
            )}
          </ProductLink>

          {variant !== 'simple' && (
            <button
              onClick={(e) => {
                e.preventDefault();
                e.stopPropagation();
                setIsPreviewOpen(true);
              }}
              className="absolute bottom-3 left-1/2 -translate-x-1/2 z-30 bg-white text-gray-600 px-10 py-2.5 rounded-full shadow-xl opacity-0 translate-y-4 group-hover:opacity-100 group-hover:translate-y-0 transition-all duration-500 hover:bg-primary-400 cursor-pointer hover:text-white font-medium text-[10px] md:text-xs uppercase tracking-widest hidden md:flex items-center gap-3 whitespace-nowrap"
            >
              <Eye size={14} />
              Quick View
            </button>
          )}

          {variant !== 'simple' && (
            <div className={wishlistButtonClass}>
              <ControlledAddToWishlistButton
                product={{
                  id,
                  variant_id: variantId,
                  name: name,
                  price: priceNow,
                  image: img,
                }}
                variant="minimal"
                controller={wishlistController}
                className="bg-white/90 backdrop-blur-sm rounded-full shadow-md text-primary-500 hover:bg-primary-500 hover:text-white transition-all duration-300"
              />
            </div>
          )}
        </div>

        <div className="p-2 md:p-3 flex flex-col grow relative">
          <span className="block h-4 truncate text-[10px] font-medium uppercase tracking-wider text-primary-400 transition-colors duration-300 md:text-[11px]">
            {category_name}
          </span>
          <ProductLink href={link} className="mb-2 block">
            <h3 className="line-clamp-2 h-10 overflow-hidden text-sm font-medium uppercase leading-5 tracking-wide text-gray-800 transition-colors duration-300 group-hover:text-primary-400 md:h-12 md:text-base md:leading-6">
              {name}
            </h3>
          </ProductLink>
          <ProductCardMeta
            viewCount={product.view_count}
            soldCount={product.sold_count}
            showViews={show_product_views}
            showSold={show_products_sold}
          />

          <div className="mt-auto pt-2">
            {/* ------------------------------------- */}
            {/* DESKTOP VARIANT (Hover to Add to Cart)*/}
            {/* ------------------------------------- */}
            <div className="hidden md:block relative h-12 overflow-hidden">
              <div className="absolute inset-0 flex items-center justify-center transition-all duration-500 group-hover:-translate-y-full group-hover:opacity-0">
                {isPriceLoading ? (
                  <Skeleton className="h-6 w-24 rounded-none" />
                ) : (
                  <div className="flex items-baseline justify-center gap-x-3">
                    {hasComparePrice && (
                      <span className="text-xs font-medium text-gray-900/30 line-through">
                        £{formatPrice(originPrice)}
                      </span>
                    )}
                    <span className="text-xl font-medium text-gray-900 whitespace-nowrap tracking-tighter leading-none">
                      {isVariantPrice && (
                        <span className="mr-1 text-[10px] font-medium uppercase tracking-widest text-gray-900/30">
                          From
                        </span>
                      )}
                      £{formatPrice(priceNow)}
                    </span>
                    {showVatLabel && (
                      <span className="text-[10px] font-medium text-gray-900/30 uppercase tracking-tighter whitespace-nowrap">
                        inc. VAT
                      </span>
                    )}
                  </div>
                )}
              </div>

              <div className="absolute inset-0 translate-y-full group-hover:translate-y-0 transition-all duration-500 flex items-center justify-center">
                <AddToBasketButton
                  product={{
                    id,
                    variant_id: variantId,
                    name: name,
                    price: priceNow,
                    image: img,
                  }}
                  variant="outline"
                  disabled={isOutOfStock || isPriceLoading}
                  className="w-full h-10 text-[11px] font-medium shadow-sm"
                />
              </div>
            </div>

            {/* ------------------------------------- */}
            {/* MOBILE VARIANT (Always visible)       */}
            {/* ------------------------------------- */}
            <div className="md:hidden flex flex-col gap-2">
              <div className="flex min-h-7 flex-wrap items-baseline justify-center gap-x-1.5 gap-y-0.5 overflow-hidden px-1">
                {isPriceLoading ? (
                  <Skeleton className="h-6 w-24 rounded-none" />
                ) : (
                  <>
                    {originPrice > priceNow && (
                      <span className="text-[10px] font-medium text-gray-900/40 line-through">
                        £{formatPrice(originPrice)}
                      </span>
                    )}
                    <span className="inline-flex min-w-0 items-baseline text-lg font-medium leading-none text-gray-900">
                      {isVariantPrice && (
                        <span className="mr-1 shrink-0 text-[9px] font-medium uppercase tracking-wider text-gray-900/40">
                          From
                        </span>
                      )}
                      <span className="truncate">£{formatPrice(priceNow)}</span>
                    </span>
                    {showVatLabel && (
                      <span className="shrink-0 text-[10px] font-medium uppercase tracking-tighter text-gray-900/30">
                        inc. VAT
                      </span>
                    )}
                  </>
                )}
              </div>
              <AddToBasketButton
                product={{
                  id,
                  variant_id: variantId,
                  name: name,
                  price: priceNow,
                  image: img,
                }}
                variant="solid"
                disabled={isOutOfStock || isPriceLoading}
                className="w-full h-11 text-[11px] font-medium"
              />
            </div>
          </div>
        </div>
      </div>

      {isPreviewOpen && (
        <PreviewProduct
          isOpen={isPreviewOpen}
          onClose={() => setIsPreviewOpen(false)}
          slug={product.slug}
        />
      )}
    </div>
  );
}

export function ProductCardItem(props: ProductCardItemProps) {
  const wishlistController = useWishlist();

  return <ProductCardItemContent {...props} wishlistController={wishlistController} />;
}

export default function ProductCard({
  products = [],
  variant = 'default',
  className = '',
  mobileLayout = 'grid',
  isPriceLoading = false,
}: {
  products?: Product[];
  variant?: ProductCardVariant;
  className?: string;
  mobileLayout?: 'grid' | 'rail';
  isPriceLoading?: boolean;
}) {
  const canRenderHoverImage = useMediaQuery(
    '(min-width: 768px) and (hover: hover) and (pointer: fine)',
  );
  const wishlistController = useWishlist();

  if (!products || products.length === 0) {
    return null;
  }

  const layoutClassName =
    mobileLayout === 'grid'
      ? 'grid grid-cols-2 gap-3 md:grid-cols-3 md:gap-4 lg:grid-cols-4 xl:grid-cols-5'
      : 'grid grid-flow-col auto-cols-[calc((100%-0.75rem)/2)] gap-3 overflow-x-auto -mx-4 px-4 py-4 snap-x snap-mandatory scroll-smooth scrollbar-hide md:mx-0 md:grid-flow-row md:auto-cols-auto md:grid-cols-3 md:gap-4 md:overflow-visible md:px-0 md:py-0 md:snap-none lg:grid-cols-4 xl:grid-cols-5';

  return (
    <div className={cn('w-full', className)}>
      <div
        className={layoutClassName}
        style={mobileLayout === 'rail' ? { WebkitOverflowScrolling: 'touch' } : undefined}
      >
        {products.map((product) => (
          <div
            key={product.id}
            className={cn('flex min-w-0 flex-col', mobileLayout === 'rail' && 'h-full snap-start')}
          >
            <ProductCardItemContent
              product={product}
              variant={variant}
              enableHoverImage={canRenderHoverImage}
              isPriceLoading={isPriceLoading}
              wishlistController={wishlistController}
            />
          </div>
        ))}
      </div>
    </div>
  );
}
