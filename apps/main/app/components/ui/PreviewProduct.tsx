import { useEffect, useMemo, useState } from 'react';
import { Dialog, DialogContent, DialogTitle, DialogDescription } from '@repo/ui/dialog';
import Link from 'next/link';
import AddToBasketButton from '@/app/components/products/AddToBasketButton';
import AddToWishlistButton from '@/app/components/products/AddToWishlistButton';
import ProductNotFoundState from '@/app/components/products/ProductNotFoundState';
import FallbackImage, { DEFAULT_IMAGE_FALLBACK, getImageListSrc } from './FallbackImage';
import {
  Star,
  Truck,
  ShieldCheck,
  RotateCcw,
  Minus,
  Plus,
  ArrowRight,
  X,
  ChevronLeft,
  ChevronRight,
} from 'lucide-react';
import SaleBtn from './SaleBtn';
import { formatPrice, cn } from '@/lib/utils';
import { useProductBySlug } from '@/app/hooks/useProduct';
import { motion, AnimatePresence } from 'framer-motion';
import { getProductDescriptionHtml } from '@/app/utils/product-description';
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

  const [activeImage, setActiveImage] = useState(DEFAULT_IMAGE_FALLBACK);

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
      if (product.images?.[0]) {
        setActiveImage(product.images[0]);
      }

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

  // Reset state when modal is closed
  useEffect(() => {
    if (!isOpen) {
      setQuantity(1);
      setActiveImage(DEFAULT_IMAGE_FALLBACK);
      setSelectedAttributes({});
    }
  }, [isOpen]);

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
  const hasDiscount = comparePrice !== null && comparePrice > priceNow;
  const descriptionHtml = useMemo(
    () => rewriteLegacyStoreLinks(getProductDescriptionHtml(product)),
    [product],
  );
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

  const images = getImageListSrc(product?.images);
  const activeIndex = images.indexOf(activeImage);

  const handleNext = () => {
    if (activeIndex < images.length - 1) {
      const nextImg = images[activeIndex + 1];
      if (nextImg) setActiveImage(nextImg);
    }
  };

  const handlePrev = () => {
    if (activeIndex > 0) {
      const prevImg = images[activeIndex - 1];
      if (prevImg) setActiveImage(prevImg);
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-[95vw] lg:max-w-[85vw] w-full p-0 overflow-hidden border-gray-400/30 shadow-[0_0_50px_-12px_rgba(0,0,0,0.25)] rounded-2xl duration-300 ease-out bg-white backdrop-blur-2xl [&>button]:hidden text-gray-900">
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
          <div className="flex flex-col lg:flex-row h-full max-h-[92vh] lg:h-[85vh] min-h-175 animate-pulse">
            {/* Skeleton Gallery */}
            <div className="w-full lg:w-[50%] bg-zinc-50/50 p-8 flex gap-6">
              <div className="flex flex-col gap-4">
                {[1, 2, 3, 4].map((i) => (
                  <div key={i} className="w-16 h-16 md:w-22 md:h-22 bg-zinc-200 rounded-xl" />
                ))}
              </div>
              <div className="flex-1 bg-zinc-200 rounded-3xl h-full" />
            </div>

            {/* Skeleton Info & Actions */}
            <div className="flex-1 p-12 space-y-10 bg-white border-l border-gray-400/30">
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
          <motion.div initial={{ opacity: 0, scale: 0.96 }} animate={{ opacity: 1, scale: 1 }}>
            <ProductNotFoundState
              actionLabel="Return to Shop"
              className="text-[10px] font-black uppercase tracking-widest text-primary-400 underline underline-offset-4 duration-300 hover:tracking-[0.2em]"
              onAction={onClose}
            />
          </motion.div>
        ) : (
          <div className="flex flex-col lg:flex-row h-full max-h-[92vh] lg:h-[85vh] min-h-125 lg:min-h-175 overflow-y-auto lg:overflow-hidden">
            {/* Column 1: Image Gallery */}
            <div className="w-full lg:w-[50%] bg-zinc-50/30 relative flex flex-col md:flex-row p-4 md:p-8 gap-4 md:gap-6 shrink-0 h-100 md:h-125 lg:h-auto overflow-hidden">
              {/* Vertical Thumbnails */}
              <div className="flex flex-row md:flex-col gap-3 md:gap-4 overflow-x-auto md:overflow-y-auto max-w-full md:max-h-full pb-2 md:pb-4 scrollbar-hide shrink-0 z-10">
                {images.map((imgUrl, i) => (
                  <motion.div
                    key={i}
                    whileHover={{ scale: 1.05 }}
                    whileTap={{ scale: 0.95 }}
                    onClick={() => setActiveImage(imgUrl)}
                    className={cn(
                      'w-16 h-16 md:w-22 md:h-22 relative rounded-xl border-2 cursor-pointer transition-all duration-500 overflow-hidden bg-white shadow-sm',
                      activeImage === imgUrl
                        ? 'border-primary-400 ring-4 ring-primary-400/10 shadow-lg shadow-primary-400/5'
                        : 'border-white hover:border-gray-400 hover:shadow-md',
                    )}
                  >
                    <FallbackImage
                      src={imgUrl}
                      alt={`thumbnail-${i}`}
                      fill
                      className={cn(
                        'object-cover transition-all duration-700',
                        activeImage === imgUrl ? 'scale-110' : 'scale-100',
                      )}
                    />
                  </motion.div>
                ))}
              </div>

              {/* Main Image Container */}
              <div className="relative flex-1 bg-white rounded-3xl border border-white shadow-[0_8px_30px_rgb(0,0,0,0.04)] overflow-hidden cursor-default group flex items-center justify-center">
                <AnimatePresence mode="wait">
                  <motion.div
                    key={activeImage}
                    initial={{ opacity: 0, x: 20, scale: 0.95 }}
                    animate={{ opacity: 1, x: 0, scale: 1 }}
                    exit={{ opacity: 0, x: -20, scale: 0.95 }}
                    transition={{ duration: 0.25, ease: [0.23, 1, 0.32, 1] }}
                    className="relative w-full h-full p-8"
                  >
                    <FallbackImage
                      src={activeImage}
                      alt={product.name}
                      fill
                      className="object-contain"
                      priority
                    />
                  </motion.div>
                </AnimatePresence>

                {/* Navigation Hit Areas (Universal) */}
                {images.length > 1 && (
                  <>
                    <div
                      className="absolute left-0 top-0 bottom-0 w-1/4 z-20 cursor-pointer"
                      onClick={(e) => {
                        e.stopPropagation();
                        handlePrev();
                      }}
                    />
                    <div
                      className="absolute right-0 top-0 bottom-0 w-1/4 z-20 cursor-pointer"
                      onClick={(e) => {
                        e.stopPropagation();
                        handleNext();
                      }}
                    />

                    {/* Visible Arrows */}
                    <button
                      type="button"
                      aria-label="Previous product image"
                      onClick={(e) => {
                        e.preventDefault();
                        e.stopPropagation();
                        handlePrev();
                      }}
                      disabled={activeIndex <= 0}
                      className={cn(
                        'absolute left-4 top-1/2 -translate-y-1/2 z-30 p-2 bg-primary-400 rounded-full shadow-md text-white hover:bg-primary-500 transition-all active:scale-95 hidden md:flex',
                        activeIndex <= 0 ? 'opacity-0 pointer-events-none' : 'opacity-100',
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
                        handleNext();
                      }}
                      disabled={activeIndex >= images.length - 1}
                      className={cn(
                        'absolute right-4 top-1/2 -translate-y-1/2 z-30 p-2 bg-primary-400 rounded-full shadow-md text-white hover:bg-primary-500 transition-all active:scale-95 hidden md:flex',
                        activeIndex >= images.length - 1
                          ? 'opacity-0 pointer-events-none'
                          : 'opacity-100',
                      )}
                    >
                      <ChevronRight size={20} strokeWidth={2.5} />
                    </button>
                  </>
                )}

                {hasDiscount && (
                  <motion.div
                    initial={{ scale: 0, rotate: -15 }}
                    animate={{ scale: 1, rotate: 0 }}
                    className="absolute top-6 left-6 z-20"
                  >
                    <SaleBtn />
                  </motion.div>
                )}
              </div>
            </div>

            {/* Column 2: Product Info & Actions */}
            <div className="w-full lg:w-[50%] p-8 md:p-12 flex flex-col lg:overflow-y-auto scroll custom-scrollbar bg-white border-l border-gray-400/30">
              <motion.div
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.1 }}
                className="mb-6 flex items-center gap-3"
              >
                <span className="bg-primary-400 text-white px-3 py-1.5 text-xs font-semibold uppercase tracking-[0.2em] rounded-full shadow-lg shadow-primary-500/10">
                  PREMIUM
                </span>
                <span className="text-primary-400 text-sm font-semibold uppercase tracking-[0.25em]">
                  {product.category_name}
                </span>
              </motion.div>

              <motion.h2
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.15 }}
                className="text-xl md:text-2xl font-semibold text-gray-900 leading-[1.1] mb-5 tracking-tight uppercase"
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
                <span className="text-xs font-semibold text-gray-900/60">
                  {rating > 0 ? rating.toFixed(1) : 'No ratings'} ({reviewCountLabel} reviews)
                </span>
              </motion.div>

              <motion.div
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.25 }}
                className="mb-4 flex flex-wrap items-center gap-3"
              >
                <span className="text-xl md:text-2xl font-semibold text-gray-900 font-primary leading-none">
                  {isVariantPrice && !selectedVariant && (
                    <span className="mr-1 text-[10px] font-bold uppercase tracking-widest text-gray-400">
                      From
                    </span>
                  )}
                  £{formatPrice(priceNow)}
                </span>
                {hasDiscount && (
                  <div className="flex items-baseline gap-2">
                    <span className="text-lg text-gray-900/10 line-through font-semibold">
                      £{formatPrice(comparePrice)}
                    </span>
                  </div>
                )}
                <span
                  className={cn(
                    'inline-flex items-center rounded-full px-3 py-1 text-[11px] font-semibold uppercase tracking-widest',
                    isOutOfStock ? 'bg-red-50 text-red-600' : 'bg-emerald-50 text-emerald-700',
                  )}
                >
                  {isOutOfStock ? 'Out of stock' : `${availableQuantity} in stock`}
                </span>
              </motion.div>

              <div className="space-y-7 pt-4 border-t border-gray-400/50">
                {/* Short Description */}
                <div className="space-y-4">
                  <h4 className="text-base font-semibold text-gray-900 uppercase tracking-[0.2em]">
                    Description
                  </h4>
                  <div
                    className="text-gray-900/70 leading-relaxed text-sm font-medium
                                            [&_p]:mb-4 [&_ul]:space-y-2 [&_ul]:mb-4 [&_li]:relative [&_li]:pl-6 
                                            [&_li::before]:content-['•'] [&_li::before]:absolute [&_li::before]:left-0 [&_li::before]:text-primary-400"
                    dangerouslySetInnerHTML={{
                      __html: descriptionHtml,
                    }}
                  />
                </div>

                {/* Purchase Controls */}
                <div className="flex flex-col gap-5 p-5 md:p-6 rounded-sm border border-gray-200 shadow-xs">
                  {/* Quantity & Options Row */}
                  <div className="flex flex-col gap-5">
                    <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                      <div className="text-gray-900 text-sm font-semibold uppercase tracking-[0.2em]">
                        Quantity
                      </div>
                      <div className="flex h-12 w-full max-w-48 items-center justify-between overflow-hidden rounded-full border border-gray-200 bg-white p-1 shadow-inner">
                        <motion.button
                          type="button"
                          whileTap={{ scale: 0.8 }}
                          onClick={(e) => {
                            e.preventDefault();
                            if (canDecreaseQuantity) setQuantity(quantity - 1);
                          }}
                          className="h-10 w-10 shrink-0 rounded-full flex items-center justify-center text-gray-900 transition-all hover:bg-zinc-50 disabled:cursor-not-allowed disabled:opacity-30"
                          disabled={!canDecreaseQuantity}
                          aria-label="Decrease quantity"
                        >
                          <Minus size={14} strokeWidth={3} />
                        </motion.button>
                        <span className="min-w-10 text-center font-black text-lg tabular-nums text-gray-900">
                          {quantity}
                        </span>
                        <motion.button
                          type="button"
                          whileTap={{ scale: 0.8 }}
                          onClick={(e) => {
                            e.preventDefault();
                            if (canIncreaseQuantity) setQuantity(quantity + 1);
                          }}
                          className="h-10 w-10 shrink-0 rounded-full flex items-center justify-center text-gray-900 transition-all hover:bg-zinc-50 disabled:cursor-not-allowed disabled:opacity-30"
                          disabled={!canIncreaseQuantity}
                          aria-label="Increase quantity"
                        >
                          <Plus size={14} strokeWidth={3} />
                        </motion.button>
                      </div>
                    </div>

                    {dynamicAttributes.length > 0 && (
                      <div className="w-full">
                        {dynamicAttributes.map((attr, idx) => (
                          <div key={idx} className="space-y-3">
                            <span className="text-[9px] font-black text-gray-900/40 uppercase tracking-[0.2em] block">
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
                                    'px-5 py-2 text-[10px] font-black transition-all border-2 uppercase tracking-[0.15em] rounded-xl',
                                    selectedAttributes[attr.name] === term.name
                                      ? 'border-primary-400 bg-primary-400 text-white shadow-lg shadow-primary-400/20'
                                      : 'border-gray-400/50 bg-white text-gray-900 hover:border-primary-500',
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
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-[1fr_auto] gap-4">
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
                      className="w-full h-12 font-semibold text-sm uppercase tracking-[0.22em] bg-linear-to-r from-primary-400 to-primary-600 border-none shadow-xl shadow-primary-400/20 hover:shadow-2xl hover:scale-[1.01] transition-all rounded-full"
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
                      className="h-12 w-12 rounded-full border border-gray-200 hover:border-primary-400 transition-all flex items-center justify-center bg-white"
                    />
                  </div>
                </div>

                {/* Extra Details Grid */}
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 py-6 border-y border-gray-400/30">
                  <div className="space-y-1">
                    <span className="text-xs font-semibold text-gray-900 uppercase tracking-widest">
                      SKU
                    </span>
                    <div className="text-gray-900 font-semibold text-sm break-words">
                      {product.sku || 'N/A'}
                    </div>
                  </div>
                  <div className="space-y-1">
                    <span className="text-xs font-semibold text-gray-900 uppercase tracking-widest">
                      Stock Status
                    </span>
                    <div className="text-gray-900 font-semibold text-sm">
                      {isOutOfStock ? 'Out of stock' : `${availableQuantity} units`}
                    </div>
                  </div>
                  <div className="space-y-1">
                    <span className="text-xs font-semibold text-gray-900 uppercase tracking-widest">
                      Category
                    </span>
                    <div className="text-gray-900 font-semibold text-sm line-clamp-2">
                      {product.category_name}
                    </div>
                  </div>
                </div>

                {/* Trust Badges & Links */}
                <div className="flex flex-col sm:flex-row items-center justify-between gap-6 pt-4">
                  <div className="grid w-full grid-cols-1 gap-4 sm:w-auto sm:grid-cols-[1.35fr_1fr_1fr] sm:items-center sm:gap-5">
                    <div className="flex items-center gap-3 text-gray-900">
                      <Truck size={14} className="shrink-0 text-primary-400" />
                      <span className="text-xs font-semibold uppercase tracking-[0.12em] whitespace-nowrap">
                        Delivery Options
                      </span>
                    </div>
                    <div className="flex items-center gap-3 text-gray-900">
                      <ShieldCheck size={14} className="text-primary-400" />
                      <span className="text-xs font-semibold uppercase tracking-[0.12em] whitespace-nowrap">
                        Certified
                      </span>
                    </div>
                    <div className="flex items-center gap-3 text-gray-900">
                      <RotateCcw size={14} className="text-primary-400" />
                      <span className="text-xs font-semibold uppercase tracking-[0.12em] whitespace-nowrap">
                        Easy Returns
                      </span>
                    </div>
                  </div>

                  <Link
                    href={`/product/${product.slug}`}
                    onClick={onClose}
                    className="flex items-center justify-center gap-3 py-2 text-sm font-semibold text-gray-900 hover:text-primary-400 transition-all uppercase tracking-[0.32em] group"
                  >
                    Details
                    <ArrowRight
                      size={12}
                      className="transition-transform group-hover:translate-x-2"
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
