'use client';
import { useState } from 'react';
import QuantitySelector from './QuantitySelector';
import AddToBasketButton from '../../components/products/AddToBasketButton';
import { Product } from '../schema/product';
import { Facebook, Twitter, Mail, Instagram } from 'lucide-react';

export default function ProductInfo({ product }: { product: Product }) {
  const [quantity, setQuantity] = useState(1);

  return (
    <div className="flex flex-col gap-8">
      <header className="space-y-3">
        <h1 className="text-[24px] md:text-[32px] font-black text-zinc-900 uppercase leading-[1.1] tracking-tighter">
          {product.name}
        </h1>

        <div className="flex items-center gap-4">
          <div className="flex flex-col">
            {product.originalPrice && (
              <span className="text-xs text-zinc-400 font-bold line-through">
                {product.currency}
                {product.originalPrice.toFixed(2)}
              </span>
            )}
            <div className="flex items-baseline gap-1.5 mt-0.5">
              <span className="text-[28px] md:text-[32px] font-black tracking-tighter text-zinc-900">
                {product.currency}
                {product.price.toFixed(2)}
              </span>
              <span className="text-xs font-black text-zinc-400 uppercase tracking-wide">
                inc. VAT
              </span>
            </div>
          </div>
        </div>

        <p className="text-xs font-black text-green-600 uppercase tracking-wide flex items-center gap-2 pt-1">
          <span className="flex h-2 w-2 relative">
            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-green-400 opacity-75"></span>
            <span className="relative inline-flex rounded-full h-2 w-2 bg-green-500"></span>
          </span>
          {product.stockStatus} – {product.dispatchTime}
        </p>
      </header>

      {/* Promo Banner */}
      {product.promoText && (
        <div className="bg-pink-50/30 border-l-4 border-pink-500 px-5 py-4">
          <p className="text-[13px] font-bold text-pink-600 uppercase tracking-tight">
            {product.promoText}
          </p>
        </div>
      )}

      <div className="text-[14px] md:text-[15px] text-zinc-600 leading-relaxed font-medium space-y-4 max-w-2xl">
        <p>{product.description}</p>
      </div>

      {product.usageSteps && product.usageSteps.length > 0 && (
        <div className="space-y-5 pt-2">
          <h3 className="text-[16px] font-black uppercase tracking-[0.2em] text-zinc-900 border-b-2 border-zinc-50 pb-3">
            Direction:
          </h3>
          <ul className="space-y-4">
            {product.usageSteps.map((step, idx) => (
              <li
                key={idx}
                className="flex gap-4 text-[13px] md:text-[14px] text-zinc-600 items-start"
              >
                <span className="shrink-0 w-8 h-8 bg-zinc-50 border border-zinc-200 flex items-center justify-center font-black text-[12px] text-zinc-900 mt-0.5">
                  {idx + 1}
                </span>
                <span className="leading-relaxed font-medium pt-1">{step}</span>
              </li>
            ))}
          </ul>
        </div>
      )}

      <div className="bg-zinc-50/50 border border-zinc-200 p-6 md:p-8 space-y-6 mt-4">
        <div
          id="main-add-to-cart"
          className="flex flex-row items-stretch justify-between gap-3 md:gap-4"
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
            variant="outline"
            className="flex-1 h-12 text-[11px] md:text-[12px] font-black uppercase tracking-widest whitespace-nowrap min-w-0"
          />
        </div>

        <div className="flex flex-col gap-5 pt-2">
          <p className="text-[14px] text-zinc-500 flex items-center gap-2 italic">
            Pay in 3 monthly interest-free payments.{' '}
            <span className="font-bold text-zinc-900 underline cursor-pointer hover:text-pink-500 transition-colors not-italic">
              Learn more
            </span>
          </p>

          <div className="flex flex-col sm:flex-row sm:items-center justify-between border-t border-zinc-200 pt-5 gap-4">
            <div className="flex items-center gap-2 text-[10px] font-bold text-zinc-500 uppercase tracking-widest">
              <div className="flex text-zinc-900 gap-0.5 tracking-tighter">
                {'★'.repeat(product.rating || 5)}
                {'☆'.repeat(5 - (product.rating || 5))}
              </div>
              <span className="text-zinc-900">Google Reviews</span>
              <span className="text-zinc-300">|</span>
              <span className="hover:text-pink-500 cursor-pointer transition-colors">
                Over {product.reviewCount || 0}+ Reviews
              </span>
            </div>

            {/* Social Share */}
            <div className="flex items-center gap-2">
              {[Facebook, Twitter, Instagram, Mail].map((Icon, i) => (
                <button
                  key={i}
                  className="w-8 h-8 flex items-center justify-center text-zinc-400 hover:text-zinc-900 transition-colors"
                >
                  <Icon size={14} strokeWidth={2} />
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
