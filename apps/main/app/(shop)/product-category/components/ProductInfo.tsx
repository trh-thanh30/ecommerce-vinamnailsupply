'use client';
import FormWholesale from '@/app/(shop)/product-category/components/FormWholesale';
import { useAuthStore } from '@/app/(shop)/store/useAuthStore';
import AddToBasketButton from '@/app/components/products/AddToBasketButton';
import StarRating from '@/app/components/ui/StarRating';
import { CURRENCY_SYMBOL } from '@/app/constants/currency';
import { useStorefrontSetting } from '@/app/hooks/useStorefrontSetting';
import { getProductDescriptionHtml } from '@/app/utils/product-description';
import { getAvailableQuantity, getVariantPrice } from '@/app/utils/product-pricing';
import { hasProductVat } from '@/app/utils/product-tax';
import { rewriteLegacyStoreLinks } from '@/app/utils/rewrite-legacy-store-links';
import { formatPrice } from '@/lib/utils';
import { DEFAULT_STOREFRONT_FOOTER_CONFIG, type Product } from '@repo/shared';
import { Facebook, Instagram, Mail, RefreshCw, ShieldCheck, Truck, Twitter } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import ProductBulkDiscount from './ProductBulkDiscount';
import QuantitySelector from './QuantitySelector';

const VARIANT_NAME_ATTRIBUTE = 'Variant';
type SelectedVariantSummary = {
  id: string;
  quantity: number;
  display_price?: number;
  display_compare_price?: number | null;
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
  const { data: storefrontSetting } = useStorefrontSetting();
  const footerConfig = storefrontSetting?.footer_config ?? DEFAULT_STOREFRONT_FOOTER_CONFIG;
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
  const hasDiscount = originPrice !== null && originPrice !== undefined && originPrice > priceNow;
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
  const productContactLinks = useMemo(() => {
    const socialLinkByPlatform = Object.fromEntries(
      footerConfig.social_links.map((link) => [link.platform, link.href]),
    );

    return [
      { label: 'Facebook', href: socialLinkByPlatform.facebook ?? '#', Icon: Facebook },
      { label: 'Twitter', href: socialLinkByPlatform.twitter ?? '#', Icon: Twitter },
      { label: 'Instagram', href: socialLinkByPlatform.instagram ?? '#', Icon: Instagram },
      {
        label: 'Email',
        href: footerConfig.email ? `mailto:${footerConfig.email}` : '#',
        Icon: Mail,
      },
    ];
  }, [footerConfig.email, footerConfig.social_links]);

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
      <header className={isHorizontal ? 'space-y-3' : 'space-y-3'}>
        {isHorizontal && (
          <div className="flex flex-wrap items-center gap-2 mb-1">
            <span className="bg-primary-400 px-1.5 py-0.5 text-[9px] font-semibold uppercase tracking-widest text-white">
              {product.category_name}
            </span>
            <span className="text-[9px] font-semibold text-zinc-400 uppercase tracking-[0.2em]">
              SKU: {product.sku || product.id.slice(-8)}
            </span>
          </div>
        )}

        <h1
          className={
            isList
              ? 'text-[18px] md:text-[20px] font-semibold uppercase leading-tight tracking-tight text-zinc-800 transition-colors duration-300 group-hover:text-primary-400'
              : isHorizontal
                ? 'text-[28px] md:text-[40px] font-semibold text-zinc-900 uppercase leading-none tracking-tighter'
                : 'text-[24px] md:text-[32px] font-semibold text-zinc-900 uppercase leading-[1.1] tracking-tighter'
          }
        >
          {product.name}
        </h1>

        <div className="flex items-center gap-6">
          <div className="flex flex-col">
            {hasDiscount && (
              <span className="text-xs text-zinc-400 font-semibold line-through">
                {currency}
                {formatPrice(originPrice)}
              </span>
            )}
            <div className="flex items-baseline gap-1.5 mt-0.5">
              <span
                className={
                  isList
                    ? 'text-[22px] md:text-[24px] font-semibold tracking-tighter text-zinc-900 leading-none'
                    : isHorizontal
                      ? 'text-[32px] md:text-[38px] font-black tracking-tighter text-zinc-900 leading-none'
                      : 'text-[28px] md:text-[32px] font-semibold tracking-tighter text-zinc-900'
                }
              >
                {isVariantPrice && !selectedVariant && (
                  <span className="mr-1 text-xs font-bold uppercase tracking-widest text-zinc-400">
                    From
                  </span>
                )}
                {currency}
                {formatPrice(priceNow)}
              </span>
              {showVatLabel && (
                <span className="text-xs font-semibold text-zinc-400 uppercase tracking-widest">
                  inc. VAT
                </span>
              )}
              {product.price_tier === 'WHOLESALE' && (
                <span className="text-[10px] font-bold text-primary-500 uppercase tracking-widest">
                  Wholesale
                </span>
              )}
              {isNormalUser && (
                <div className="flex items-center gap-1.5 ml-2 select-none shrink-0">
                  <span className="text-zinc-300 text-xs">|</span>
                  <button
                    type="button"
                    onClick={() => setShowWholesaleModal(true)}
                    className="text-[11px] font-bold text-primary-400 hover:text-primary-500 hover:underline underline-offset-4 uppercase tracking-widest transition-colors flex items-center gap-1 cursor-pointer"
                  >
                    Salon Price?
                  </button>
                </div>
              )}
            </div>
          </div>

          {isHorizontal && !isList && (
            <>
              <div className="h-10 w-px bg-zinc-200 hidden sm:block"></div>
              <div className="hidden sm:flex flex-col gap-1">
                <p className="text-[10px] font-semibold text-zinc-400 uppercase tracking-widest">
                  Availability
                </p>
                <p
                  className={`text-xs font-black uppercase tracking-wide flex items-center gap-2 ${availabilityClassName}`}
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
          <div className="flex flex-wrap gap-x-6 gap-y-2 mt-4 pt-4 border-t border-zinc-100 pb-2">
            <div className="flex items-center gap-2">
              <span className="text-xs font-semibold text-zinc-400 uppercase tracking-widest">
                SKU:
              </span>
              <span className="text-xs font-semibold  text-zinc-900">{product.sku || 'N/A'}</span>
            </div>
            {product.barcode && (
              <div className="flex items-center gap-2">
                <span className="text-xs font-semibold text-zinc-400 uppercase tracking-widest">
                  Barcode:
                </span>
                <span className="text-xs font-semibold  text-zinc-900">{product.barcode}</span>
              </div>
            )}
            {product.weight && (
              <div className="flex items-center gap-2">
                <span className="text-[9px] font-semibold  text-zinc-400 uppercase tracking-widest">
                  Weight:
                </span>
                <span className="text-[10px] font-semibold  text-zinc-900">{product.weight}kg</span>
              </div>
            )}
          </div>
        )}

        {!isHorizontal && (
          <p
            className={`text-xs font-semibold uppercase tracking-wide flex items-center gap-2 pt-1 ${availabilityClassName}`}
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
              ? `In Stock (${availableQuantity}) – Usually dispatched within 24 hours`
              : 'Out of Stock'}
          </p>
        )}
      </header>

      {/* Promo Banner - Optional, using a placeholder logic for now since API doesn't have it explicitly */}
      {hasDiscount && (
        <div
          className={
            isHorizontal
              ? 'bg-primary-50 border border-primary-100 px-4 py-3 rounded-sm flex items-center justify-between group cursor-default'
              : 'bg-primary-50 border-l-4 border-primary-500 px-5 py-4'
          }
        >
          <p className="text-[12px] font-semibold  text-primary-600 uppercase tracking-tight">
            Special Offer: SAVE {Math.round((1 - priceNow / originPrice) * 100)}%
          </p>
          {isHorizontal && !isList && (
            <span className="text-[10px] font-black text-primary-400 uppercase group-hover:text-primary-600 transition-colors">
              Limited Time Only
            </span>
          )}
        </div>
      )}

      {/* Variants Selection */}
      {dynamicAttributes.length > 0 && (
        <div className="space-y-5 pt-6 border-t border-zinc-100">
          {dynamicAttributes.map((attr, idx) => (
            <div key={idx} className="space-y-2.5">
              <div className="flex justify-between items-center">
                <span className="text-[10px] font-semibold text-zinc-500 uppercase tracking-[0.18em]">
                  {attr.name}
                </span>
                <span className="text-[10px] font-semibold text-primary-500 uppercase tracking-wide">
                  Selected: {selectedAttributes[attr.name]}
                </span>
              </div>
              <div className="flex flex-wrap gap-2.5">
                {attr.terms.map((term, tIdx) => (
                  <button
                    key={tIdx}
                    onClick={() => handleAttributeSelect(attr.name, term.name)}
                    className={`min-h-10 px-4 py-2 text-[11px] font-semibold transition-all border uppercase tracking-[0.12em] shadow-sm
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
        <div className="flex flex-wrap gap-2 pt-4">
          {product.tags.map((tag, i) => (
            <span
              key={i}
              className="text-xs font-semibold text-zinc-500 uppercase tracking-widest border border-zinc-200 px-2 py-1 hover:border-primary-400 hover:text-primary-400 transition-colors cursor-default"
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
            <p className="text-[9px] font-semibold  text-zinc-400 uppercase tracking-widest">
              Brand
            </p>
            <p className="text-xs font-semibold uppercase text-zinc-700">
              {product.brand_name || 'Professional'}
            </p>
          </div>
          <div className="space-y-1">
            <p className="text-[9px] font-semibold  text-zinc-400 uppercase tracking-widest">
              Shipping
            </p>
            <p className="text-xs font-semibold uppercase text-zinc-700">24h Dispatch</p>
          </div>
        </div>
      )}

      {!isList && (
        <div className={isList ? 'space-y-4' : 'space-y-6'}>
          <div
            className="max-w-2xl overflow-hidden wrap-break-word text-[13px] font-medium leading-relaxed text-zinc-600 md:text-[14px]
                      **:max-w-full **:wrap-break-word [&_a]:break-all [&_p]:mb-4 [&_ul]:mb-4 [&_ul]:space-y-2 [&_li]:relative [&_li]:pl-6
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
            ? 'space-y-4 mt-2'
            : isHorizontal
              ? 'bg-white border-2 border-zinc-900 p-6 md:p-8 space-y-6 mt-4 shadow-[8px_8px_0px_0px_rgba(24,24,27,1)]'
              : 'bg-white p-0 space-y-5 mt-6'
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
                ? 'h-12 w-full rounded-none border-primary-400 bg-primary-400 py-3 text-[12px] font-black uppercase tracking-[0.2em] text-white md:w-52 md:bg-white md:text-primary-400 md:hover:bg-primary-400 md:hover:text-white'
                : isHorizontal
                  ? 'flex-1 h-12 text-[12px] font-black uppercase tracking-[0.2em] bg-zinc-900 text-white hover:bg-zinc-800 transition-all active:scale-[0.98]'
                  : 'w-full h-12 min-h-12 sm:flex-1 text-[11px] md:text-[12px] font-black uppercase tracking-widest whitespace-nowrap min-w-35'
            }
          />
        </div>
        {isOutOfStock && (
          <p className="text-xs font-semibold uppercase tracking-wide text-red-600">
            This item is currently unavailable. Please check back later.
          </p>
        )}

        <div className="flex flex-col gap-4 pt-1">
          {isHorizontal && !isList && (
            <div className="grid grid-cols-[1.35fr_1fr_1fr] items-center gap-3 border-b border-zinc-100 pb-5">
              <div className="flex flex-col items-center text-center gap-2">
                <Truck size={18} className="text-zinc-900" />
                <span className="text-[9px] font-semibold uppercase tracking-[0.12em] leading-tight text-zinc-500">
                  Delivery Options
                </span>
              </div>
              <div className="flex flex-col items-center text-center gap-2 border-x border-zinc-100">
                <ShieldCheck size={18} className="text-zinc-900" />
                <span className="text-[9px] font-semibold uppercase tracking-[0.12em] leading-tight text-zinc-500">
                  Genuine Product
                </span>
              </div>
              <div className="flex flex-col items-center text-center gap-2">
                <RefreshCw size={18} className="text-zinc-900" />
                <span className="text-[9px] font-semibold uppercase tracking-[0.12em] leading-tight text-zinc-500">
                  30-Day Returns
                </span>
              </div>
            </div>
          )}

          <div
            className={
              isHorizontal
                ? 'flex flex-col sm:flex-row sm:items-center justify-between border-t border-zinc-100 pt-4 gap-4'
                : 'flex flex-col sm:flex-row sm:items-center justify-between pt-2 gap-4'
            }
          >
            <div className="flex items-center gap-2 text-sm font-semibold text-zinc-500 uppercase tracking-widest">
              <StarRating rating={product.avg_rating || 0} size={12} className="gap-1" />
              <span className="text-sm text-gray-700">Reviews</span>
              <span className="text-zinc-400">|</span>
              <span className="transition-colors">{reviewCountLabel}</span>
            </div>

            {/* Social Share - Hidden in List for space */}
            {!isList && (
              <div className="flex items-center gap-2.5">
                {productContactLinks.map(({ label, href, Icon }) => (
                  <a
                    key={label}
                    href={href}
                    target={href?.startsWith('mailto:') ? undefined : '_blank'}
                    rel={href?.startsWith('mailto:') ? undefined : 'noopener noreferrer'}
                    aria-label={label}
                    className="w-8 h-8 flex items-center justify-center rounded-full bg-primary-400 text-white hover:bg-primary-500 transition-transform hover:scale-105 shadow-sm hover:shadow-md"
                  >
                    <Icon size={14} strokeWidth={2.5} />
                  </a>
                ))}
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
