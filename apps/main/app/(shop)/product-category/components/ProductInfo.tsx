'use client';
import { useAuthStore } from '@/app/(shop)/store/useAuthStore';
import AddToBasketButton from '@/app/components/products/AddToBasketButton';
import StarRating from '@/app/components/ui/StarRating';
import FormWholesale from '@/app/components/wholesale/FormWholesale';
import { CURRENCY_SYMBOL } from '@/app/constants/currency';
import { getProductDescriptionHtml } from '@/app/utils/product-description';
import { getAvailableQuantity, getVariantPrice } from '@/app/utils/product-pricing';
import { resolveProductPricePresentation } from '@/app/utils/product-price-presentation';
import { hasProductVat } from '@/app/utils/product-tax';
import { rewriteLegacyStoreLinks } from '@/app/utils/rewrite-legacy-store-links';
import { formatPrice } from '@/lib/utils';
import { type Product } from '@repo/shared';
import { CreditCard, RefreshCw, ShieldCheck, Truck } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import ProductBulkDiscount from './ProductBulkDiscount';
import QuantitySelector from './QuantitySelector';

const VARIANT_NAME_ATTRIBUTE = 'Variant';
type SelectedVariantSummary = {
  id: string;
  quantity: number;
  display_price?: number;
  display_compare_price?: number | null;
  price_tier?: 'PUBLIC' | 'WHOLESALE';
  price?: number;
};

export default function ProductInfo({
  product,
  layout = 'default',
  quantity: controlledQuantity,
  setQuantity: controlledSetQuantity,
  onSelectedVariantChange,
}: {
  product: Product;
  layout?: 'default' | 'horizontal' | 'list';
  quantity?: number;
  setQuantity?: (quantity: number) => void;
  onSelectedVariantChange?: (variant?: SelectedVariantSummary) => void;
}) {
  const [localQuantity, setLocalQuantity] = useState(1);
  const [selectedAttributes, setSelectedAttributes] = useState<Record<string, string>>({});
  const user = useAuthStore((state) => state.user);
  const isWholesale = user?.customer_tier === 'WHOLESALE';
  const isNormalUser = !isWholesale;
  const [showWholesaleModal, setShowWholesaleModal] = useState(false);
  const descriptionHtml = useMemo(
    () => rewriteLegacyStoreLinks(getProductDescriptionHtml(product)),
    [product],
  );

  const quantity = controlledQuantity ?? localQuantity;
  const setQuantity = controlledSetQuantity ?? setLocalQuantity;

  const isHorizontal = layout === 'horizontal' || layout === 'list';
  const isList = layout === 'list';
  const showVatLabel = hasProductVat(product);
  const activeVariants = useMemo(
    () => product.variants?.filter((variant) => variant.is_active) ?? [],
    [product.variants],
  );

  // Extract unique attributes and their unique values from variants
  const dynamicAttributes = useMemo(() => {
    if (!activeVariants.length) return [];

    const attrMap: Record<string, Set<string>> = {};
    activeVariants.forEach((v) => {
      Object.entries(v.attributes ?? {}).forEach(([name, value]) => {
        if (!attrMap[name]) attrMap[name] = new Set();
        attrMap[name].add(value as string);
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

  // Initial selection
  useEffect(() => {
    if (product && dynamicAttributes.length > 0) {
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
  const fallbackVariant = activeVariants[0];
  const priceVariant = selectedVariant ?? fallbackVariant;
  const priceNow = priceVariant
    ? getVariantPrice(priceVariant)
    : Number(product.display_price ?? product.sale_price ?? product.base_price);
  const originPrice = priceVariant
    ? (priceVariant.display_compare_price ?? null)
    : product.display_compare_price;
  const isVariantPrice = !!priceVariant;
  const priceTier = priceVariant?.price_tier ?? product.price_tier;
  const { hasComparePrice, isWholesalePrice, isSalePrice, savingsPercent } =
    resolveProductPricePresentation({
      price: priceNow,
      comparePrice: originPrice,
      priceTier,
    });
  const currency = CURRENCY_SYMBOL;
  const availableQuantity = Math.max(
    0,
    activeVariants.length ? (priceVariant?.quantity ?? 0) : (product.quantity ?? 0),
  );
  const isOutOfStock = availableQuantity <= 0;
  const reviewCountLabel = new Intl.NumberFormat('en-US', {
    notation: 'compact',
    maximumFractionDigits: 1,
  }).format(product.review_count || 0);
  useEffect(() => {
    if (isOutOfStock) return;

    const nextQuantity = Math.min(Math.max(1, quantity), availableQuantity);
    if (nextQuantity !== quantity) {
      setQuantity(nextQuantity);
    }
  }, [availableQuantity, isOutOfStock, quantity, setQuantity]);
  const availabilityClassName = isOutOfStock ? 'text-red-600' : 'text-green-600';

  useEffect(() => {
    onSelectedVariantChange?.(
      priceVariant
        ? {
            id: priceVariant.id,
            quantity: priceVariant.quantity,
            display_price: priceVariant.display_price,
            display_compare_price: priceVariant.display_compare_price,
            price_tier: priceVariant.price_tier,
            price: priceVariant.price,
          }
        : undefined,
    );
  }, [onSelectedVariantChange, priceVariant]);

  const handleAttributeSelect = (name: string, term: string) => {
    setSelectedAttributes((prev) => ({
      ...prev,
      [name]: term,
    }));
  };
  return (
    <div className="flex min-w-0 flex-col gap-6">
      <header className="flex flex-col gap-4">
        {isHorizontal && (
          <div className="flex flex-wrap items-center gap-2">
            <span className="bg-primary-400 px-1.5 py-0.5 text-[9px] font-medium uppercase tracking-widest text-white">
              {product.category_name}
            </span>
            <span className="text-[9px] font-medium text-zinc-400 uppercase tracking-[0.2em]">
              SKU: {product.sku || product.id.slice(-8)}
            </span>
          </div>
        )}

        <h1
          className={
            isList
              ? 'text-[18px] md:text-[20px] font-medium uppercase leading-tight tracking-tight text-zinc-800 transition-colors duration-300 group-hover:text-primary-400'
              : isHorizontal
                ? 'text-[28px] md:text-[40px] font-medium text-zinc-900 uppercase leading-none tracking-tighter'
                : 'text-[24px] md:text-[32px] font-medium text-zinc-900 uppercase leading-[1.1] tracking-tighter'
          }
        >
          {product.name}
        </h1>

        <div className="flex items-center gap-6">
          <div className="flex flex-col">
            {hasComparePrice && (
              <span className="text-sm text-zinc-400 font-medium line-through">
                {currency}
                {formatPrice(originPrice)}
              </span>
            )}
            <div className="flex items-baseline gap-1.5">
              <span
                className={
                  isList
                    ? 'text-[22px] md:text-[24px] font-normal tracking-wide text-zinc-900 leading-none'
                    : isHorizontal
                      ? 'text-[32px] md:text-[38px] font-normal tracking-wide text-zinc-900 leading-none'
                      : 'text-[28px] md:text-[32px] font-normal tracking-wide text-zinc-900 leading-none'
                }
              >
                {isVariantPrice && !selectedVariant && (
                  <span className="mr-1 text-xs font-medium uppercase tracking-widest text-zinc-400">
                    From
                  </span>
                )}
                {currency}
                {formatPrice(priceNow)}
              </span>
              {showVatLabel && (
                <span className="text-xs font-normal text-zinc-400 uppercase tracking-widest">
                  inc. VAT
                </span>
              )}
              {isWholesalePrice && (
                <span className="text-xs font-medium text-primary-500 uppercase tracking-widest">
                  Salon price
                </span>
              )}
              {isNormalUser && (
                <div className="flex items-center gap-1.5 ml-2 select-none shrink-0">
                  <span className="text-zinc-300 text-xs">|</span>
                  <button
                    type="button"
                    onClick={() => setShowWholesaleModal(true)}
                    className="text-xs font-medium text-primary-400 hover:text-primary-500 hover:underline underline-offset-4 uppercase tracking-widest transition-colors flex items-center gap-1 cursor-pointer"
                  >
                    Register for Salon price
                  </button>
                </div>
              )}
            </div>
          </div>

          {isHorizontal && !isList && (
            <>
              <div className="h-10 w-px bg-zinc-200 hidden sm:block"></div>
              <div className="hidden sm:flex flex-col gap-1">
                <p className="text-[10px] font-medium text-zinc-400 uppercase tracking-widest">
                  Availability
                </p>
                <p
                  className={`text-xs font-medium uppercase tracking-wide flex items-center gap-2 ${availabilityClassName}`}
                >
                  <span className="flex h-2 w-2 relative">
                    {!isOutOfStock && (
                      <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-green-400 opacity-75"></span>
                    )}
                    <span
                      className={`relative inline-flex rounded-full h-2 w-2 ${
                        isOutOfStock ? 'bg-red-500' : 'bg-green-500'
                      }`}
                    ></span>
                  </span>
                  {availableQuantity > 0 ? `In Stock (${availableQuantity})` : 'Out of Stock'}
                </p>
              </div>
            </>
          )}
        </div>

        {/* Extra Product Info */}
        {!isList && (
          <div className="flex flex-wrap gap-x-6 gap-y-2 border-t border-gray-200 pt-4">
            <div className="flex items-center gap-2">
              <span className="text-xs font-normal text-zinc-400 uppercase tracking-widest">
                SKU:
              </span>
              <span className="text-xs font-medium text-zinc-900">{product.sku || 'N/A'}</span>
            </div>
            {product.barcode && (
              <div className="flex items-center gap-2">
                <span className="text-xs font-normal text-zinc-400 uppercase tracking-widest">
                  Barcode:
                </span>
                <span className="text-xs font-medium text-zinc-900">{product.barcode}</span>
              </div>
            )}
            {product.weight && (
              <div className="flex items-center gap-2">
                <span className="text-xs font-normal text-zinc-400 uppercase tracking-widest">
                  Weight:
                </span>
                <span className="text-xs font-medium text-zinc-900">{product.weight}kg</span>
              </div>
            )}
          </div>
        )}

        {!isHorizontal && (
          <p
            className={`flex items-center gap-2 text-xs font-medium uppercase tracking-wide ${availabilityClassName}`}
          >
            <span className="flex h-2 w-2 relative">
              {!isOutOfStock && (
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-green-400 opacity-75"></span>
              )}
              <span
                className={`relative inline-flex rounded-full h-2 w-2 ${
                  isOutOfStock ? 'bg-red-500' : 'bg-green-500'
                }`}
              ></span>
            </span>
            {availableQuantity > 0
              ? `In Stock: ${availableQuantity} – Usually dispatched within 24 hours`
              : 'Out of Stock'}
          </p>
        )}
      </header>

      {/* Promo Banner - Optional, using a placeholder logic for now since API doesn't have it explicitly */}
      {hasComparePrice && (
        <div
          className={
            isHorizontal
              ? 'bg-primary-50 border border-primary-100 px-4 py-3 rounded-sm flex items-center justify-between group cursor-default'
              : 'bg-primary-50 border-l-4 border-primary-500 px-5 py-4'
          }
        >
          <p className="text-[12px] font-medium  text-primary-600 uppercase tracking-tight">
            {isWholesalePrice
              ? `Your Salon Price: You save ${savingsPercent}% with your Salon account`
              : `Special Offer: SAVE ${savingsPercent}%`}
          </p>
          {isHorizontal && !isList && isSalePrice && (
            <span className="text-[10px] font-medium text-primary-400 uppercase group-hover:text-primary-600 transition-colors">
              Limited Time Only
            </span>
          )}
        </div>
      )}

      {/* Variants Selection */}
      {dynamicAttributes.length > 0 && (
        <div className="space-y-4">
          {dynamicAttributes.map((attr, idx) => (
            <div key={idx} className="space-y-2.5">
              <div className="flex justify-between items-center">
                <span className="text-[10px] font-medium text-zinc-500 uppercase tracking-[0.18em]">
                  {attr.name}
                </span>
                <span className="text-xs font-medium text-primary-500 uppercase tracking-wide">
                  Selected: {selectedAttributes[attr.name]}
                </span>
              </div>
              <div className="flex flex-wrap gap-2.5">
                {attr.terms.map((term, tIdx) => (
                  <button
                    key={tIdx}
                    onClick={() => handleAttributeSelect(attr.name, term.name)}
                    className={`min-h-10 px-4 py-2 text-xs cursor-pointer font-medium transition-all border uppercase tracking-[0.12em] shadow-sm
                      ${
                        selectedAttributes[attr.name] === term.name
                          ? 'border-primary-400 bg-primary-50 text-primary-600 shadow-primary-100'
                          : 'border-zinc-200 bg-white text-zinc-700 hover:border-zinc-400 hover:bg-zinc-50'
                      }`}
                  >
                    {term.name}
                  </button>
                ))}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Tags Display */}
      {!isList && product.tags && product.tags.length > 0 && (
        <div className="flex flex-wrap gap-2">
          {product.tags.map((tag, i) => (
            <span
              key={i}
              className="text-xs font-medium text-zinc-500 uppercase tracking-widest border border-zinc-200 px-2 py-1 hover:border-primary-400 hover:text-primary-400 transition-colors cursor-default"
            >
              #{tag.name}
            </span>
          ))}
        </div>
      )}

      {/* Key Info Grid - Only Horizontal/List */}
      {isHorizontal && (
        <div
          className={`grid grid-cols-2 gap-4 border-y border-zinc-100 ${isList ? 'py-3' : 'py-6'}`}
        >
          <div className="space-y-1">
            <p className="text-[9px] font-medium  text-zinc-400 uppercase tracking-widest">Brand</p>
            <p className="text-xs font-medium uppercase text-zinc-700">
              {product.brand_name || 'Professional'}
            </p>
          </div>
          <div className="space-y-1">
            <p className="text-[9px] font-medium  text-zinc-400 uppercase tracking-widest">
              Shipping
            </p>
            <p className="text-xs font-medium uppercase text-zinc-700">24h Dispatch</p>
          </div>
        </div>
      )}

      {!isList && (
        <div className={isList ? 'space-y-4' : 'space-y-6'}>
          <div
            className="max-w-2xl overflow-hidden wrap-break-word text-[13px] font-normal leading-relaxed text-zinc-600 md:text-[14px]
                      **:max-w-full **:wrap-break-word [&_a]:break-all [&_p]:mb-4 [&_p:last-child]:mb-0 [&_ul]:mb-4 [&_ul]:space-y-2 [&_li]:relative [&_li]:pl-6
                      [&_li::before]:content-['•'] [&_li::before]:absolute [&_li::before]:left-0 [&_li::before]:text-zinc-400"
            dangerouslySetInnerHTML={{
              __html: descriptionHtml,
            }}
          />
        </div>
      )}

      {!isList && (
        <ProductBulkDiscount
          discount={product.discount}
          quantity={quantity}
          setQuantity={setQuantity}
          availableQuantity={availableQuantity}
        />
      )}

      <div
        className={
          isList
            ? 'space-y-4'
            : isHorizontal
              ? 'space-y-4 border-2 border-zinc-900 bg-white p-6 shadow-[8px_8px_0px_0px_rgba(24,24,27,1)] md:p-8'
              : 'space-y-4 bg-white p-0'
        }
      >
        <div
          id="main-add-to-cart"
          className="flex flex-col items-stretch justify-start gap-3 sm:flex-row"
        >
          <div className="h-12 shrink-0">
            <QuantitySelector
              quantity={quantity}
              setQuantity={setQuantity}
              maxQuantity={availableQuantity}
            />
          </div>
          <AddToBasketButton
            product={{
              id: product.id,
              variant_id: priceVariant?.id,
              name: product.name,
              price: priceNow,
              image: product.images[0] || '',
            }}
            quantity={quantity}
            disabled={isOutOfStock}
            variant={isList ? 'outline' : isHorizontal ? 'default' : 'outline'}
            className={
              isList
                ? 'h-12 w-full rounded-none border-primary-400 bg-primary-400 py-3 text-[12px] font-medium uppercase tracking-[0.2em] text-white md:w-52 md:bg-white md:text-primary-400 md:hover:bg-primary-400 md:hover:text-white'
                : isHorizontal
                  ? 'flex-1 h-12 text-[12px] font-medium uppercase tracking-[0.2em] bg-zinc-900 text-white hover:bg-zinc-800 transition-all active:scale-[0.98]'
                  : 'w-full h-12 min-h-12 sm:flex-1 text-[11px] md:text-[12px] font-medium uppercase tracking-widest whitespace-nowrap min-w-35'
            }
          />
        </div>
        {isOutOfStock && (
          <p className="text-xs font-medium uppercase tracking-wide text-red-600">
            This item is currently unavailable. Please check back later.
          </p>
        )}

        <div className="flex flex-col gap-4 mt-6">
          {isHorizontal && !isList && (
            <div className="grid grid-cols-[1.35fr_1fr_1fr] items-center gap-3 border-b border-zinc-100 pb-5">
              <div className="flex flex-col items-center text-center gap-2">
                <Truck size={18} className="text-zinc-900" />
                <span className="text-[9px] font-medium uppercase tracking-[0.12em] leading-tight text-zinc-500">
                  Delivery Options
                </span>
              </div>
              <div className="flex flex-col items-center text-center gap-2 border-x border-zinc-100">
                <ShieldCheck size={18} className="text-zinc-900" />
                <span className="text-[9px] font-medium uppercase tracking-[0.12em] leading-tight text-zinc-500">
                  Genuine Product
                </span>
              </div>
              <div className="flex flex-col items-center text-center gap-2">
                <RefreshCw size={18} className="text-zinc-900" />
                <span className="text-[9px] font-medium uppercase tracking-[0.12em] leading-tight text-zinc-500">
                  30-Day Returns
                </span>
              </div>
            </div>
          )}

          <div
            className={
              isHorizontal
                ? 'flex flex-col sm:flex-row sm:items-center justify-between border-t border-zinc-100 pt-4 gap-4'
                : 'flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between'
            }
          >
            <div className="flex items-center gap-2 text-sm font-normal text-zinc-500 uppercase tracking-widest">
              <StarRating rating={product.avg_rating || 0} size={12} className="gap-1" />
              <span className="text-sm text-gray-700">Reviews</span>
              <span className="text-zinc-400">|</span>
              <span className="transition-colors">{reviewCountLabel}</span>
            </div>

            {/* Purchase reassurance - hidden in list layout for space */}
            {!isList && (
              <div className="flex flex-wrap items-center gap-x-6 gap-y-2 text-[10px] font-medium uppercase tracking-widest text-gray-700">
                <span className="flex items-center gap-2">
                  <CreditCard size={14} className="text-primary-400" />
                  Secure checkout
                </span>
                <span className="flex items-center gap-2">
                  <RefreshCw size={14} className="text-primary-400" />
                  Returns policy
                </span>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Salon/Wholesale Membership Dialog */}
      <FormWholesale
        user={user}
        showWholesaleModal={showWholesaleModal}
        setShowWholesaleModal={setShowWholesaleModal}
      />
    </div>
  );
}
