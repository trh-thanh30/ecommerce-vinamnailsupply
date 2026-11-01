import { useEffect, useMemo, useState } from 'react';
import { Dialog, DialogContent, DialogTitle, DialogDescription } from '@repo/ui/dialog';
import Link from 'next/link';
import AddToBasketButton from '@/app/components/products/AddToBasketButton';
import AddToWishlistButton from '@/app/components/products/AddToWishlistButton';
import ProductNotFoundState from '@/app/components/products/ProductNotFoundState';
import FallbackImage, { DEFAULT_IMAGE_FALLBACK, getImageListSrc } from './FallbackImage';
import { Star, Minus, Plus, ArrowRight, X, ChevronLeft, ChevronRight } from 'lucide-react';
import SaleBtn from './SaleBtn';
import { resolveProductPricePresentation } from '@/app/utils/product-price-presentation';
import { formatPrice, cn } from '@/lib/utils';
import { useProductBySlug } from '@/app/hooks/useProduct';
import { motion } from 'framer-motion';
import useEmblaCarousel from 'embla-carousel-react';
import { getProductDescriptionHtml, hasVisibleHtmlContent } from '@/app/utils/product-description';
import { getAvailableQuantity, getVariantPrice } from '@/app/utils/product-pricing';
import { rewriteLegacyStoreLinks } from '@/app/utils/rewrite-legacy-store-links';

interface PreviewProductProps {
  isOpen: boolean;
  onClose: () => void;
  slug: string;
}

const VARIANT_NAME_ATTRIBUTE = 'Variant';

export default function PreviewProduct({ isOpen, onClose, slug }: PreviewProductProps) {
  const [quantity, setQuantity] = useState(1);

  const { data: product, isLoading, error } = useProductBySlug(isOpen ? slug : null);

  const [selectedAttributes, setSelectedAttributes] = useState<Record<string, string>>({});
  const activeVariants = useMemo(
    () => product?.variants?.filter((variant) => variant.is_active) ?? [],
    [product?.variants],
  );

  // Extract unique attributes and their unique values from variants
  const dynamicAttributes = useMemo(() => {
    if (!activeVariants.length) return [];

    const attrMap: Record<string, Set<string>> = {};
    activeVariants.forEach((v) => {
      Object.entries(v.attributes).forEach(([name, value]) => {
        if (!attrMap[name]) attrMap[name] = new Set();
        attrMap[name].add(value);
      });
    });

    if (Object.keys(attrMap).length === 0) {
      return [
        {
          name: VARIANT_NAME_ATTRIBUTE,
          terms: activeVariants.map((variant) => ({ name: variant.name })),
        },
      ];
    }

    return Object.entries(attrMap).map(([name, values]) => ({
      name,
      terms: Array.from(values).map((v) => ({ name: v })),
    }));
  }, [activeVariants]);

  useEffect(() => {
    if (product) {
      // Initialize attributes with the first in-stock variant where possible.
      const initialVariant =
        activeVariants.find((variant) => getAvailableQuantity(variant) > 0) ?? activeVariants[0];
      const initial: Record<string, string> = {};
      dynamicAttributes.forEach((attr) => {
        const initialValue =
          attr.name === VARIANT_NAME_ATTRIBUTE
            ? initialVariant?.name
            : initialVariant?.attributes?.[attr.name];
        if (initialValue) {
          initial[attr.name] = initialValue;
        } else if (attr.terms[0]) {
          initial[attr.name] = attr.terms[0].name;
        }
      });
      setSelectedAttributes(initial);
    }
  }, [product, dynamicAttributes, activeVariants]);

  const selectedVariant = useMemo(() => {
    if (!activeVariants.length || dynamicAttributes.length === 0) return undefined;

    return activeVariants.find((variant) => {
      if (VARIANT_NAME_ATTRIBUTE in selectedAttributes) {
        return variant.name === selectedAttributes[VARIANT_NAME_ATTRIBUTE];
      }

      return Object.entries(selectedAttributes).every(
        ([name, value]) => variant.attributes?.[name] === value,
      );
    });
  }, [activeVariants, dynamicAttributes.length, selectedAttributes]);

  const images = useMemo(() => getImageListSrc(product?.images), [product?.images]);
  const [emblaRef, emblaApi] = useEmblaCarousel({
    align: 'start',
    containScroll: 'trimSnaps',
    loop: false,
  });
  const [activeIndex, setActiveIndex] = useState(0);

  useEffect(() => {
    if (!emblaApi) return;

    const syncSelectedIndex = () => setActiveIndex(emblaApi.selectedScrollSnap());

    syncSelectedIndex();
    emblaApi.on('select', syncSelectedIndex);
    emblaApi.on('reInit', syncSelectedIndex);

    return () => {
      emblaApi.off('select', syncSelectedIndex);
      emblaApi.off('reInit', syncSelectedIndex);
    };
  }, [emblaApi]);

  useEffect(() => {
    if (!emblaApi) return;

    emblaApi.scrollTo(0, true);
    setActiveIndex(0);
  }, [emblaApi, slug]);

  // Reset state when modal is closed
  useEffect(() => {
    if (!isOpen) {
      setQuantity(1);
      setSelectedAttributes({});
      setActiveIndex(0);
      emblaApi?.scrollTo(0, true);
    }
  }, [emblaApi, isOpen]);

  const fallbackVariant = activeVariants[0];
  const priceVariant = selectedVariant ?? fallbackVariant;
  const priceNow = product
    ? priceVariant
      ? getVariantPrice(priceVariant)
      : Number(product.display_price ?? product.sale_price ?? product.base_price)
    : 0;
  const comparePrice = priceVariant
    ? (priceVariant.display_compare_price ?? null)
    : (product?.display_compare_price ?? null);
  const isVariantPrice = !!priceVariant;
  const priceTier = priceVariant?.price_tier ?? product?.price_tier;
  const { badgeText, hasComparePrice } = resolveProductPricePresentation({
    price: priceNow,
    comparePrice,
    priceTier,
  });
  const descriptionHtml = useMemo(
    () => rewriteLegacyStoreLinks(getProductDescriptionHtml(product)),
    [product],
  );
  const hasDescription = hasVisibleHtmlContent(descriptionHtml);
  const availableQuantity = product
    ? activeVariants.length
      ? getAvailableQuantity(priceVariant)
      : getAvailableQuantity(product)
    : 0;
  const isOutOfStock = availableQuantity <= 0;
  const canDecreaseQuantity = quantity > 1 && !isOutOfStock;
  const canIncreaseQuantity = quantity < availableQuantity && !isOutOfStock;
  const rating = product?.avg_rating ?? 0;
  const reviewCountLabel = new Intl.NumberFormat('en-US', {
    notation: 'compact',
    maximumFractionDigits: 1,
  }).format(product?.review_count ?? 0);

  useEffect(() => {
    if (isOutOfStock) return;
    const nextQuantity = Math.min(Math.max(1, quantity), availableQuantity);
    if (nextQuantity !== quantity) {
      setQuantity(nextQuantity);
    }
  }, [availableQuantity, isOutOfStock, quantity]);

  if (!product && !isLoading) return null;

  const handleAttributeSelect = (name: string, term: string) => {
    setSelectedAttributes((prev) => ({
      ...prev,
      [name]: term,
    }));
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-h-[calc(100vh-1.5rem)] w-full max-w-[95vw] gap-0 overflow-hidden rounded-none border-border bg-background p-0 text-foreground shadow-2xl duration-300 ease-out sm:rounded-lg lg:max-w-[85vw] [&>button]:hidden">
        <button
          type="button"
          onClick={onClose}
          className="absolute right-4 top-4 z-50 p-1.5 bg-white rounded-full text-zinc-900 hover:bg-zinc-100 transition-all active:scale-95 border border-zinc-200 shadow-md"
          aria-label="Close product preview"
        >
          <X size={16} strokeWidth={3} />
        </button>
        <DialogTitle className="sr-only">
          {isLoading
            ? 'Loading Product Preview'
            : error || !product
              ? 'Product Not Found'
              : `Product Preview - ${product.name}`}
        </DialogTitle>
        <DialogDescription className="sr-only">
          {isLoading
            ? 'Please wait while we fetch the product details.'
            : error || !product
              ? 'The requested product could not be found.'
              : `Detailed preview of ${product.name} including images, price, and attributes.`}
        </DialogDescription>
        {isLoading ? (
          <div className="flex max-h-[calc(100vh-1.5rem)] flex-col animate-pulse lg:h-[80vh] lg:max-h-190 lg:flex-row">
            {/* Skeleton Gallery */}
            <div className="flex w-full gap-6 bg-muted/30 p-6 lg:w-[48%] lg:p-8">
              <div className="flex flex-col gap-4">
                {[1, 2, 3, 4].map((i) => (
                  <div key={i} className="h-16 w-16 rounded-md bg-muted md:h-20 md:w-20" />
                ))}
              </div>
              <div className="h-full flex-1 rounded-lg bg-muted" />
            </div>

            {/* Skeleton Info & Actions */}
            <div className="flex-1 space-y-8 border-l border-border bg-background p-8">
              <div className="space-y-4">
                <div className="h-4 w-24 bg-zinc-200 rounded-full" />
                <div className="h-14 w-full bg-zinc-200 rounded-2xl" />
              </div>
              <div className="h-8 w-48 bg-zinc-200 rounded-full" />
              <div className="space-y-6">
                <div className="h-40 w-full bg-zinc-100 rounded-3xl" />
                <div className="h-48 w-full bg-zinc-50 rounded-3xl" />
              </div>
              <div className="h-10 w-full bg-zinc-200 rounded-xl" />
            </div>
          </div>
        ) : error || !product ? (
          <motion.div
            initial={{ opacity: 0, scale: 0.98 }}
            animate={{ opacity: 1, scale: 1 }}
            className="flex max-h-[calc(100vh-1.5rem)] flex-col overflow-y-auto lg:h-[80vh] lg:max-h-190 lg:flex-row lg:overflow-hidden"
          >
            <div className="relative flex h-100 w-full shrink-0 items-center justify-center overflow-hidden bg-muted/30 p-6 md:h-125 md:p-8 lg:h-auto lg:w-[48%]">
              <div className="relative h-full w-full overflow-hidden rounded-lg border border-border bg-background shadow-sm">
                <FallbackImage
                  src={DEFAULT_IMAGE_FALLBACK}
                  alt="Product image unavailable"
                  fill
                  fallbackVariant="card"
                  className="object-contain p-10 opacity-70"
                />
              </div>
            </div>

            <div className="flex w-full items-center border-l border-border bg-background lg:w-[52%] lg:overflow-y-auto">
              <ProductNotFoundState
                actionLabel="Close preview"
                className="border border-primary-400 bg-background px-6 py-3 text-[10px] font-medium uppercase tracking-widest text-primary-500 transition-colors hover:bg-primary-400 hover:text-white"
                onAction={onClose}
              />
            </div>
          </motion.div>
        ) : (
          <div className="flex max-h-[calc(100vh-1.5rem)] flex-col overflow-y-auto lg:h-[80vh] lg:max-h-190 lg:flex-row lg:overflow-hidden">
            {/* Column 1: Image Gallery */}
            <div className="relative flex h-100 w-full shrink-0 flex-col gap-4 overflow-hidden bg-muted/30 p-4 md:h-125 md:flex-row md:gap-5 md:p-6 lg:h-auto lg:w-[48%]">
              {/* Vertical Thumbnails */}
              <div className="flex flex-row md:flex-col gap-3 md:gap-4 overflow-x-auto md:overflow-y-auto max-w-full md:max-h-full pb-2 md:pb-4 scrollbar-hide shrink-0 z-10">
                {images.map((imgUrl, i) => (
                  <motion.div
                    key={i}
                    whileHover={{ scale: 1.05 }}
                    whileTap={{ scale: 0.95 }}
                    onClick={() => emblaApi?.scrollTo(i)}
                    className={cn(
                      'relative h-16 w-16 cursor-pointer overflow-hidden rounded-md border bg-background shadow-sm transition-all duration-300 md:h-20 md:w-20',
                      activeIndex === i
                        ? 'border-primary-400 ring-4 ring-primary-400/10 shadow-lg shadow-primary-400/5'
                        : 'border-border hover:border-primary-300 hover:shadow-md',
                    )}
                  >
                    <FallbackImage
                      src={imgUrl}
                      alt={`thumbnail-${i}`}
                      fill
                      className={cn(
                        'object-cover transition-all duration-700',
                        activeIndex === i ? 'scale-110' : 'scale-100',
                      )}
                    />
                  </motion.div>
                ))}
              </div>

              {/* Main Image Container */}
              <div className="group relative flex flex-1 cursor-default items-center justify-center overflow-hidden rounded-lg border border-border bg-background shadow-sm">
                <div ref={emblaRef} className="h-full w-full overflow-hidden">
                  <div className="flex h-full touch-pan-y">
                    {images.map((imgUrl, index) => (
                      <div
                        key={`${imgUrl}-${index}`}
                        className="relative h-full min-w-0 flex-[0_0_100%] p-8"
                      >
                        <FallbackImage
                          src={imgUrl}
                          alt={`${product.name} - image ${index + 1}`}
                          fill
                          className="object-contain"
                          priority={index === 0}
                        />
                      </div>
                    ))}
                  </div>
                </div>

                {/* Navigation Hit Areas (Universal) */}
                {images.length > 1 && (
                  <>
                    {/* Visible Arrows */}
                    <button
                      type="button"
                      aria-label="Previous product image"
                      onClick={(e) => {
                        e.preventDefault();
                        e.stopPropagation();
                        emblaApi?.scrollPrev();
                      }}
                      disabled={activeIndex === 0}
                      className={cn(
                        'absolute left-4 top-1/2 -translate-y-1/2 z-30 p-2 bg-primary-400 rounded-full shadow-md text-white hover:bg-primary-500 transition-all active:scale-95 hidden md:flex',
                        activeIndex === 0 ? 'opacity-0 pointer-events-none' : 'opacity-100',
                      )}
                    >
                      <ChevronLeft size={20} strokeWidth={2.5} />
                    </button>
                    <button
                      type="button"
                      aria-label="Next product image"
                      onClick={(e) => {
                        e.preventDefault();
                        e.stopPropagation();
                        emblaApi?.scrollNext();
                      }}
                      disabled={activeIndex === images.length - 1}
                      className={cn(
                        'absolute right-4 top-1/2 -translate-y-1/2 z-30 p-2 bg-primary-400 rounded-full shadow-md text-white hover:bg-primary-500 transition-all active:scale-95 hidden md:flex',
                        activeIndex === images.length - 1
                          ? 'opacity-0 pointer-events-none'
                          : 'opacity-100',
                      )}
                    >
                      <ChevronRight size={20} strokeWidth={2.5} />
                    </button>
                  </>
                )}

                {badgeText && (
                  <motion.div
                    initial={{ scale: 0, rotate: -15 }}
                    animate={{ scale: 1, rotate: 0 }}
                    className="absolute top-6 left-6 z-20"
                  >
                    <SaleBtn text={badgeText} />
                  </motion.div>
                )}
              </div>
            </div>

            {/* Column 2: Product Info & Actions */}
            <div className="custom-scrollbar flex w-full flex-col border-l border-border bg-background p-6 md:p-8 lg:w-[52%] lg:overflow-y-auto lg:pb-6">
              <motion.div
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.1 }}
                className="mb-6 flex items-center gap-3"
              >
                <span className="bg-primary-400 text-white px-3 py-1.5 text-xs font-medium uppercase tracking-[0.2em] rounded-full shadow-lg shadow-primary-500/10">
                  PREMIUM
                </span>
                <span className="text-primary-400 text-sm font-medium uppercase tracking-[0.25em]">
                  {product.category_name}
                </span>
              </motion.div>

              <motion.h2
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.15 }}
                className="mb-5 text-xl font-medium uppercase leading-[1.1] tracking-tight text-foreground md:text-2xl"
              >
                {product.name}
              </motion.h2>

              <motion.div
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.2 }}
                className="flex items-center gap-4 mb-8"
              >
                <div className="flex items-center gap-1 text-primary-400">
                  {[...Array(5)].map((_, i) => (
                    <Star
                      key={i}
                      size={14}
                      fill="currentColor"
                      className={i < Math.round(rating) ? 'text-primary-400' : 'text-zinc-200'}
                    />
                  ))}
                </div>
                <span className="text-xs font-medium text-muted-foreground">
                  {rating > 0 ? rating.toFixed(1) : 'No ratings'} ({reviewCountLabel} reviews)
                </span>
              </motion.div>

              <motion.div
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.25 }}
                className="mb-4 flex flex-wrap items-center gap-3"
              >
                <span className="text-xl font-medium leading-none text-foreground md:text-2xl">
                  {isVariantPrice && !selectedVariant && (
                    <span className="mr-1 text-[10px] font-medium uppercase tracking-widest text-muted-foreground">
                      From
                    </span>
                  )}
                  £{formatPrice(priceNow)}
                </span>
                {hasComparePrice && (
                  <div className="flex items-baseline gap-2">
                    <span className="text-lg font-medium text-muted-foreground line-through">
                      £{formatPrice(comparePrice)}
                    </span>
                  </div>
                )}
                <span
                  className={cn(
                    'inline-flex items-center rounded-full px-3 py-1 text-[11px] font-medium uppercase tracking-widest',
                    isOutOfStock ? 'bg-red-50 text-red-600' : 'bg-emerald-50 text-emerald-700',
                  )}
                >
                  {isOutOfStock ? 'Out of stock' : `${availableQuantity} in stock`}
                </span>
              </motion.div>

              <div className="flex flex-1 flex-col gap-7 border-t border-border pt-4">
                {/* Short Description */}
                {hasDescription && (
                  <div className="space-y-4">
                    <h4 className="text-base font-medium uppercase tracking-[0.2em] text-foreground text-primary-400">
                      Description
                    </h4>
                    <div
                      className="text-sm font-normal leading-relaxed text-muted-foreground
                                            [&_p]:mb-4 [&_p:last-child]:mb-0 [&_ul]:space-y-2 [&_ul]:mb-4 [&_li]:relative [&_li]:pl-6
                                            [&_li::before]:content-['•'] [&_li::before]:absolute [&_li::before]:left-0 [&_li::before]:text-primary-400"
                      dangerouslySetInnerHTML={{
                        __html: descriptionHtml,
                      }}
                    />
                  </div>
                )}

                {/* Unified purchase and product details panel */}
                <div className="overflow-hidden border border-border bg-background shadow-xs lg:mt-auto">
                  <div className="flex flex-col gap-5 p-5 md:p-6">
                    {dynamicAttributes.length > 0 && (
                      <div className="w-full">
                        {dynamicAttributes.map((attr, idx) => (
                          <div key={idx} className="space-y-3">
                            <span className="block text-[9px] font-medium uppercase tracking-[0.2em] text-muted-foreground">
                              Select {attr.name}
                            </span>
                            <div className="flex flex-wrap gap-2">
                              {attr.terms.map((term, tIdx) => (
                                <motion.button
                                  type="button"
                                  key={tIdx}
                                  whileHover={{ scale: 1.05 }}
                                  whileTap={{ scale: 0.95 }}
                                  onClick={(e) => {
                                    e.preventDefault();
                                    handleAttributeSelect(attr.name, term.name);
                                  }}
                                  className={cn(
                                    'border px-5 py-2 text-[10px] font-medium uppercase tracking-[0.15em] transition-colors',
                                    selectedAttributes[attr.name] === term.name
                                      ? 'border-primary-400 bg-primary-400 text-white shadow-lg shadow-primary-400/20'
                                      : 'border-border bg-background text-foreground hover:border-primary-500',
                                  )}
                                >
                                  {term.name}
                                </motion.button>
                              ))}
                            </div>
                          </div>
                        ))}
                      </div>
                    )}

                    <div className="grid grid-cols-[auto_minmax(0,1fr)_auto] items-stretch gap-2">
                      <div
                        className="flex h-12 w-28 items-center justify-between overflow-hidden border border-border bg-background sm:w-32"
                        aria-label="Quantity"
                      >
                        <motion.button
                          type="button"
                          whileTap={{ scale: 0.8 }}
                          onClick={(e) => {
                            e.preventDefault();
                            if (canDecreaseQuantity) setQuantity(quantity - 1);
                          }}
                          className="flex h-full w-9 shrink-0 items-center justify-center text-foreground transition-colors hover:bg-muted disabled:cursor-not-allowed disabled:opacity-30 sm:w-10"
                          disabled={!canDecreaseQuantity}
                          aria-label="Decrease quantity"
                        >
                          <Minus size={14} strokeWidth={3} />
                        </motion.button>
                        <span className="min-w-6 text-center text-base font-medium tabular-nums text-foreground">
                          {quantity}
                        </span>
                        <motion.button
                          type="button"
                          whileTap={{ scale: 0.8 }}
                          onClick={(e) => {
                            e.preventDefault();
                            if (canIncreaseQuantity) setQuantity(quantity + 1);
                          }}
                          className="flex h-full w-9 shrink-0 items-center justify-center text-foreground transition-colors hover:bg-muted disabled:cursor-not-allowed disabled:opacity-30 sm:w-10"
                          disabled={!canIncreaseQuantity}
                          aria-label="Increase quantity"
                        >
                          <Plus size={14} strokeWidth={3} />
                        </motion.button>
                      </div>

                      <AddToBasketButton
                        product={{
                          id: product.id || '',
                          variant_id: priceVariant?.id,
                          name: product.name || '',
                          price: priceNow,
                          image: product.images?.[0] || DEFAULT_IMAGE_FALLBACK,
                        }}
                        quantity={quantity}
                        variant="default"
                        disabled={isOutOfStock}
                        showIcon
                        className="h-12 min-w-0 w-full rounded-none border-primary-400 bg-primary-400 px-2 text-[10px] font-medium uppercase tracking-[0.12em] text-white shadow-none transition-colors hover:bg-primary-500 hover:shadow-none sm:text-xs sm:tracking-[0.18em]"
                      />
                      <AddToWishlistButton
                        product={{
                          id: product.id || '',
                          variant_id: priceVariant?.id,
                          name: product.name || '',
                          price: priceNow,
                          image: product.images?.[0] || DEFAULT_IMAGE_FALLBACK,
                        }}
                        variant="minimal"
                        className="flex h-12 w-12 items-center justify-center rounded-none border border-border bg-background transition-colors hover:border-primary-400"
                      />
                    </div>
                  </div>

                  <Link
                    href={`/product/${product.slug}`}
                    onClick={onClose}
                    className="group flex w-full items-center justify-center gap-2 border-t border-border bg-background py-3.5 text-sm font-medium uppercase tracking-[0.2em] text-foreground transition-colors hover:bg-primary-50/40 hover:text-primary-500"
                  >
                    View full details
                    <ArrowRight
                      size={14}
                      className="transition-transform group-hover:translate-x-1"
                    />
                  </Link>
                </div>
              </div>
            </div>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}
