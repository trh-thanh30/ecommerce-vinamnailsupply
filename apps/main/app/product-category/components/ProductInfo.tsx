'use client';
import { useState } from 'react';
import QuantitySelector from './QuantitySelector';
import AddToBasketButton from '@/app/components/products/AddToBasketButton';
import { Product } from '@/app/product-category/schema/product';
import { Facebook, Twitter, Mail, Instagram, Truck, ShieldCheck, RefreshCw } from 'lucide-react';

export default function ProductInfo({
  product,
  layout = 'default',
}: {
  product: Product;
  layout?: 'default' | 'horizontal' | 'list';
}) {
  const [quantity, setQuantity] = useState(1);
  const isHorizontal = layout === 'horizontal' || layout === 'list';
  const isList = layout === 'list';

  return (
    <div className="flex flex-col gap-6">
      <header className={isHorizontal ? 'space-y-3' : 'space-y-3'}>
        {isHorizontal && (
          <div className="flex flex-wrap items-center gap-2 mb-1">
            <span className="text-[9px] font-black bg-zinc-900 text-white px-1.5 py-0.5 uppercase tracking-widest">
              {product.category.split(' - ')[0]}
            </span>
            <span className="text-[9px] font-bold text-zinc-400 uppercase tracking-[0.2em]">
              SKU: {product.id.split('-').pop()}
            </span>
          </div>
        )}

        <h1
          className={
            isList
              ? 'text-[18px] md:text-[20px] font-black text-zinc-900 uppercase leading-tight tracking-tight'
              : isHorizontal
                ? 'text-[28px] md:text-[40px] font-black text-zinc-900 uppercase leading-none tracking-tighter'
                : 'text-[24px] md:text-[32px] font-black text-zinc-900 uppercase leading-[1.1] tracking-tighter'
          }
        >
          {product.name}
        </h1>

        <div className="flex items-center gap-6">
          <div className="flex flex-col">
            {product.originalPrice && (
              <span className="text-[10px] text-zinc-400 font-bold line-through">
                {product.currency}
                {product.originalPrice.toFixed(2)}
              </span>
            )}
            <div className="flex items-baseline gap-1.5 mt-0.5">
              <span
                className={
                  isList
                    ? 'text-[22px] md:text-[24px] font-black tracking-tighter text-zinc-900 leading-none'
                    : isHorizontal
                      ? 'text-[32px] md:text-[38px] font-black tracking-tighter text-zinc-900 leading-none'
                      : 'text-[28px] md:text-[32px] font-black tracking-tighter text-zinc-900'
                }
              >
                {product.currency}
                {product.price.toFixed(2)}
              </span>
              <span className="text-[9px] font-black text-zinc-400 uppercase tracking-widest">
                inc. VAT
              </span>
            </div>
          </div>

          {isHorizontal && !isList && (
            <>
              <div className="h-10 w-px bg-zinc-200 hidden sm:block"></div>
              <div className="hidden sm:flex flex-col gap-1">
                <p className="text-[10px] font-bold text-zinc-400 uppercase tracking-widest">
                  Availability
                </p>
                <p className="text-xs font-black text-green-600 uppercase tracking-wide flex items-center gap-2">
                  <span className="flex h-2 w-2 relative">
                    <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-green-400 opacity-75"></span>
                    <span className="relative inline-flex rounded-full h-2 w-2 bg-green-500"></span>
                  </span>
                  {product.stockStatus}
                </p>
              </div>
            </>
          )}
        </div>

        {!isHorizontal && (
          <p className="text-xs font-black text-green-600 uppercase tracking-wide flex items-center gap-2 pt-1">
            <span className="flex h-2 w-2 relative">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-green-400 opacity-75"></span>
              <span className="relative inline-flex rounded-full h-2 w-2 bg-green-500"></span>
            </span>
            {product.stockStatus} – {product.dispatchTime}
          </p>
        )}
      </header>

      {/* Promo Banner */}
      {product.promoText && (
        <div
          className={
            isHorizontal
              ? 'bg-pink-50/50 border border-pink-100 px-4 py-3 rounded-sm flex items-center justify-between group cursor-default'
              : 'bg-pink-50/30 border-l-4 border-pink-500 px-5 py-4'
          }
        >
          <p className="text-[12px] font-bold text-pink-600 uppercase tracking-tight">
            {product.promoText}
          </p>
          {isHorizontal && !isList && (
            <span className="text-[10px] font-black text-pink-400 uppercase group-hover:text-pink-600 transition-colors">
              Apply Auto
            </span>
          )}
        </div>
      )}

      {/* Key Info Grid - Only Horizontal/List */}
      {isHorizontal && (
        <div
          className={`grid grid-cols-2 gap-4 border-y border-zinc-100 ${isList ? 'py-3' : 'py-6'}`}
        >
          <div className="space-y-1">
            <p className="text-[9px] font-bold text-zinc-400 uppercase tracking-widest">
              Collection
            </p>
            <p className="text-xs font-black text-zinc-900 uppercase">
              {product.collection || 'Professional'}
            </p>
          </div>
          <div className="space-y-1">
            <p className="text-[9px] font-bold text-zinc-400 uppercase tracking-widest">Shipping</p>
            <p className="text-xs font-black text-zinc-900 uppercase">
              {product.dispatchTime.split('within')[1] || '24h'}
            </p>
          </div>
        </div>
      )}

      <div className={isList ? 'space-y-4' : 'space-y-6'}>
        <div className="text-[13px] md:text-[14px] text-zinc-600 leading-relaxed font-medium max-w-2xl">
          <p>{product.description}</p>
        </div>
      </div>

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
          className="flex flex-row items-stretch justify-start gap-3 md:gap-4"
        >
          <div className="shrink-0">
            <QuantitySelector quantity={quantity} setQuantity={setQuantity} />
          </div>
          <AddToBasketButton
            product={{
              id: product.id,
              name: product.name,
              price: product.price,
              image: product.images[0] || '',
            }}
            quantity={quantity}
            variant={isList ? 'solid' : isHorizontal ? 'default' : 'outline'}
            className={
              isList
                ? 'w-full md:w-52 bg-emerald hover:bg-emerald/90 text-white rounded-none py-3 h-12 text-[12px] font-black uppercase tracking-[0.2em]'
                : isHorizontal
                  ? 'flex-1 h-12 text-[12px] font-black uppercase tracking-[0.2em] bg-zinc-900 text-white hover:bg-zinc-800 transition-all active:scale-[0.98]'
                  : 'flex-1 h-12 text-[11px] md:text-[12px] font-black uppercase tracking-widest whitespace-nowrap min-w-0'
            }
          />
        </div>

        <div className="flex flex-col gap-4 pt-1">
          {isHorizontal && !isList && (
            <div className="grid grid-cols-3 gap-2 border-b border-zinc-100 pb-5">
              <div className="flex flex-col items-center text-center gap-2">
                <Truck size={18} className="text-zinc-900" />
                <span className="text-[9px] font-bold uppercase tracking-tighter leading-tight text-zinc-500">
                  Free Delivery
                </span>
              </div>
              <div className="flex flex-col items-center text-center gap-2 border-x border-zinc-100">
                <ShieldCheck size={18} className="text-zinc-900" />
                <span className="text-[9px] font-bold uppercase tracking-tighter leading-tight text-zinc-500">
                  Genuine Product
                </span>
              </div>
              <div className="flex flex-col items-center text-center gap-2">
                <RefreshCw size={18} className="text-zinc-900" />
                <span className="text-[9px] font-bold uppercase tracking-tighter leading-tight text-zinc-500">
                  30-Day Returns
                </span>
              </div>
            </div>
          )}

          <div className="flex flex-col sm:flex-row sm:items-center justify-between border-t border-zinc-100 pt-4 gap-4">
            <div className="flex items-center gap-2 text-[9px] font-bold text-zinc-500 uppercase tracking-widest">
              <div className="flex text-zinc-900 gap-0.5 tracking-tighter">
                {'★'.repeat(product.rating || 5)}
                {'☆'.repeat(5 - (product.rating || 5))}
              </div>
              <span className="text-zinc-900">Reviews</span>
              <span className="text-zinc-300">|</span>
              <span className="hover:text-pink-500 cursor-pointer transition-colors">
                {product.reviewCount || 0}+
              </span>
            </div>

            {/* Social Share - Hidden in List for space */}
            {!isList && (
              <div className="flex items-center gap-2">
                {[Facebook, Twitter, Instagram, Mail].map((Icon, i) => (
                  <button
                    key={i}
                    className={
                      isHorizontal
                        ? 'w-8 h-8 flex items-center justify-center text-zinc-400 hover:text-zinc-900 transition-colors border border-transparent hover:border-zinc-200 rounded-full'
                        : 'w-8 h-8 flex items-center justify-center text-zinc-400 hover:text-zinc-900 transition-colors'
                    }
                  >
                    <Icon size={14} strokeWidth={2} />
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
