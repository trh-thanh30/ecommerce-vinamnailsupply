'use client';
import React, { useState, useMemo, useEffect } from 'react';
import QuantitySelector from './QuantitySelector';
import AddToBasketButton from '@/app/components/products/AddToBasketButton';
import { type Product } from '@repo/shared';
import { Facebook, Twitter, Mail, Instagram, Truck, ShieldCheck, RefreshCw } from 'lucide-react';
import { formatPrice } from '@/lib/utils';
import { CURRENCY_SYMBOL } from '@/app/constants/currency';

export default function ProductInfo({
  product,
  layout = 'default',
  quantity: controlledQuantity,
  setQuantity: controlledSetQuantity,
}: {
  product: Product;
  layout?: 'default' | 'horizontal' | 'list';
  quantity?: number;
  setQuantity?: (quantity: number) => void;
}) {
  const [localQuantity, setLocalQuantity] = useState(1);
  const [selectedAttributes, setSelectedAttributes] = useState<Record<string, string>>({});
  const quantity = controlledQuantity ?? localQuantity;
  const setQuantity = controlledSetQuantity ?? setLocalQuantity;

  const isHorizontal = layout === 'horizontal' || layout === 'list';
  const isList = layout === 'list';

  // Extract unique attributes and their unique values from variants
  const dynamicAttributes = useMemo(() => {
    if (!product?.variants) return [];

    const attrMap: Record<string, Set<string>> = {};
    product.variants.forEach((v) => {
      Object.entries(v.attributes).forEach(([name, value]) => {
        if (!attrMap[name]) attrMap[name] = new Set();
        attrMap[name].add(value as string);
      });
    });

    return Object.entries(attrMap).map(([name, values]) => ({
      name,
      terms: Array.from(values).map((v) => ({ name: v })),
    }));
  }, [product]);

  // Initial selection
  useEffect(() => {
    if (product && dynamicAttributes.length > 0) {
      const initial: Record<string, string> = {};
      dynamicAttributes.forEach((attr) => {
        if (attr.terms[0]) initial[attr.name] = attr.terms[0].name;
      });
      setSelectedAttributes(initial);
    }
  }, [product, dynamicAttributes]);

  const priceNow = product.display_price ?? product.sale_price ?? product.base_price;
  const originPrice = product.display_compare_price;
  const hasDiscount = originPrice !== null && originPrice !== undefined && originPrice > priceNow;
  const currency = CURRENCY_SYMBOL;

  const handleAttributeSelect = (name: string, term: string) => {
    setSelectedAttributes((prev) => ({
      ...prev,
      [name]: term,
    }));
  };

  return (
    <div className="flex flex-col gap-6">
      <header className={isHorizontal ? 'space-y-3' : 'space-y-3'}>
        {isHorizontal && (
          <div className="flex flex-wrap items-center gap-2 mb-1">
            <span className="text-[9px] font-semibold bg-zinc-900 text-white px-1.5 py-0.5 uppercase tracking-widest">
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
              ? 'text-[18px] md:text-[20px] font-semibold text-zinc-900 uppercase leading-tight tracking-tight'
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
              <span className="text-[10px] text-zinc-400 font-semibold line-through">
                {currency}
                {formatPrice(originPrice)}
              </span>
            )}
            <div className="flex items-baseline gap-1.5 mt-0.5">
              <span
                className={
                  isList
                    ? 'text-[22px] md:text-[24px] font-black tracking-tighter text-zinc-900 leading-none'
                    : isHorizontal
                      ? 'text-[32px] md:text-[38px] font-black tracking-tighter text-zinc-900 leading-none'
                      : 'text-[28px] md:text-[32px] font-semibold tracking-tighter text-zinc-900'
                }
              >
                {currency}
                {formatPrice(priceNow)}
              </span>
              <span className="text-xs font-semibold text-zinc-400 uppercase tracking-widest">
                inc. VAT
              </span>
              {product.price_tier === 'WHOLESALE' && (
                <span className="text-[10px] font-bold text-primary-500 uppercase tracking-widest">
                  Wholesale
                </span>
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
                <p className="text-xs font-black text-green-600 uppercase tracking-wide flex items-center gap-2">
                  <span className="flex h-2 w-2 relative">
                    <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-green-400 opacity-75"></span>
                    <span className="relative inline-flex rounded-full h-2 w-2 bg-green-500"></span>
                  </span>
                  {product.quantity > 0 ? `In Stock (${product.quantity})` : 'In Stock'}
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
          <p className="text-xs font-semibold text-green-600 uppercase tracking-wide flex items-center gap-2 pt-1">
            <span className="flex h-2 w-2 relative">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-green-400 opacity-75"></span>
              <span className="relative inline-flex rounded-full h-2 w-2 bg-green-500"></span>
            </span>
            {product.quantity > 0
              ? `In Stock (${product.quantity}) – Usually dispatched within 24 hours`
              : 'In Stock – Usually dispatched within 24 hours'}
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
        <div className="space-y-6 pt-6 border-t border-zinc-100">
          {dynamicAttributes.map((attr, idx) => (
            <div key={idx} className="space-y-3">
              <div className="flex justify-between items-center">
                <span className="text-[10px] font-black text-zinc-900 uppercase tracking-[0.2em]">
                  {attr.name}
                </span>
                <span className="text-[9px] font-semibold  text-zinc-400 uppercase">
                  Selected: {selectedAttributes[attr.name]}
                </span>
              </div>
              <div className="flex flex-wrap gap-2">
                {attr.terms.map((term, tIdx) => (
                  <button
                    key={tIdx}
                    onClick={() => handleAttributeSelect(attr.name, term.name)}
                    className={`px-4 py-2 text-[10px] font-black transition-all border uppercase tracking-widest
                                                            ${
                                                              selectedAttributes[attr.name] ===
                                                              term.name
                                                                ? 'border-zinc-900 bg-zinc-900 text-white shadow-lg'
                                                                : 'border-zinc-200 bg-white text-zinc-900 hover:border-zinc-900'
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
            <p className="text-xs font-semibold  text-zinc-900 uppercase">
              {product.brand_name || 'Professional'}
            </p>
          </div>
          <div className="space-y-1">
            <p className="text-[9px] font-semibold  text-zinc-400 uppercase tracking-widest">
              Shipping
            </p>
            <p className="text-xs font-semibold  text-zinc-900 uppercase">24h Dispatch</p>
          </div>
        </div>
      )}

      {!isList && (
        <div className={isList ? 'space-y-4' : 'space-y-6'}>
          <div
            className="text-[13px] md:text-[14px] text-zinc-600 leading-relaxed font-medium max-w-2xl
                      [&_p]:mb-4 [&_ul]:space-y-2 [&_ul]:mb-4 [&_li]:relative [&_li]:pl-6 
                      [&_li::before]:content-['•'] [&_li::before]:absolute [&_li::before]:left-0 [&_li::before]:text-zinc-400"
            dangerouslySetInnerHTML={{
              __html: product.short_desc || product.description || '',
            }}
          />
        </div>
      )}

      <div
        className={
          isList
            ? 'space-y-4 mt-2'
            : isHorizontal
              ? 'bg-white border-2 border-zinc-900 p-6 md:p-8 space-y-6 mt-4 shadow-[8px_8px_0px_0px_rgba(24,24,27,1)]'
              : 'bg-zinc-50/50 border border-zinc-200 p-6 md:p-8 space-y-6 mt-4'
        }
      >
        <div
          id="main-add-to-cart"
          className="flex flex-wrap items-stretch justify-start gap-3 md:gap-4"
        >
          <div className="shrink-0">
            <QuantitySelector quantity={quantity} setQuantity={setQuantity} />
          </div>
          <AddToBasketButton
            product={{
              id: product.id,
              name: product.name,
              price: priceNow,
              image: product.images[0] || '',
            }}
            quantity={quantity}
            variant={isList ? 'solid' : isHorizontal ? 'default' : 'outline'}
            className={
              isList
                ? 'w-full md:w-52 bg-primary-500 hover:bg-primary-600 text-white rounded-none py-3 h-12 text-[12px] font-black uppercase tracking-[0.2em]'
                : isHorizontal
                  ? 'flex-1 h-12 text-[12px] font-black uppercase tracking-[0.2em] bg-zinc-900 text-white hover:bg-zinc-800 transition-all active:scale-[0.98]'
                  : 'flex-1 h-12 text-[11px] md:text-[12px] font-black uppercase tracking-widest whitespace-nowrap min-w-[140px]'
            }
          />
        </div>

        <div className="flex flex-col gap-4 pt-1">
          {isHorizontal && !isList && (
            <div className="grid grid-cols-3 gap-2 border-b border-zinc-100 pb-5">
              <div className="flex flex-col items-center text-center gap-2">
                <Truck size={18} className="text-zinc-900" />
                <span className="text-[9px] font-semibold  uppercase tracking-tighter leading-tight text-zinc-500">
                  Free Delivery
                </span>
              </div>
              <div className="flex flex-col items-center text-center gap-2 border-x border-zinc-100">
                <ShieldCheck size={18} className="text-zinc-900" />
                <span className="text-[9px] font-semibold  uppercase tracking-tighter leading-tight text-zinc-500">
                  Genuine Product
                </span>
              </div>
              <div className="flex flex-col items-center text-center gap-2">
                <RefreshCw size={18} className="text-zinc-900" />
                <span className="text-sm font-semibold uppercase tracking-tighter leading-tight text-zinc-500">
                  30-Day Returns
                </span>
              </div>
            </div>
          )}

          <div className="flex flex-col sm:flex-row sm:items-center justify-between border-t border-zinc-100 pt-4 gap-4">
            <div className="flex items-center gap-2 text-sm font-semibold text-zinc-500 uppercase tracking-widest">
              <div className="flex text-zinc-900 gap-0.5 tracking-tighter">
                {'★'.repeat(5)}
                {'☆'.repeat(0)}
              </div>
              <span className="text-sm text-gray-700">Reviews</span>
              <span className="text-zinc-400">|</span>
              <span className="hover:text-primary-500 cursor-pointer transition-colors">1200+</span>
            </div>

            {/* Social Share - Hidden in List for space */}
            {!isList && (
              <div className="flex items-center gap-2.5">
                {[Facebook, Twitter, Instagram, Mail].map((Icon, i) => (
                  <button
                    key={i}
                    className="w-8 h-8 flex items-center justify-center rounded-full bg-primary-400 text-white hover:bg-primary-500 transition-transform hover:scale-105 shadow-sm hover:shadow-md"
                  >
                    <Icon size={14} strokeWidth={2.5} />
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
