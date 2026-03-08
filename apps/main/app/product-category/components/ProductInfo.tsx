'use client';
import { useState } from 'react';
import QuantitySelector from './QuantitySelector';
import AddToBasketButton from '../../components/products/AddToBasketButton';
import { Product } from '../schema/product';
import { CheckCircle2, Facebook, Twitter, Mail, Instagram } from 'lucide-react';

export default function ProductInfo({ product }: { product: Product }) {
  const [quantity, setQuantity] = useState(1);

  return (
    <div className="flex flex-col gap-8">
      <header className="space-y-3">
        <h1 className="text-[28px] text-zinc-900 uppercase leading-[1.1] tracking-tight">
          {product.name}
        </h1>

        <div className="flex items-center gap-4">
          <div className="flex flex-col">
            {product.originalPrice && (
              <span className="text-[11px] text-zinc-300 line-through">
                {product.currency}
                {product.originalPrice.toFixed(2)}
              </span>
            )}
            <div className="flex items-baseline gap-1.5">
              <span className="text-[28px] font-black tracking-tighter">
                {product.currency}
                {product.price.toFixed(2)}
              </span>
              <span className="text-[10px] font-bold text-zinc-400 uppercase tracking-widest">
                inc. VAT
              </span>
            </div>
          </div>
        </div>

        <p className="text-[10px] font-bold text-green-600 uppercase tracking-widest flex items-center gap-2">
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
          <p className="text-[12px] text-pink-600 uppercase tracking-tight">{product.promoText}</p>
        </div>
      )}

      <div className="text-[12px] text-zinc-500 leading-relaxed font-medium space-y-4 max-w-2xl">
        <p>{product.description}</p>
      </div>

      {product.usageSteps && product.usageSteps.length > 0 && (
        <div className="space-y-5 pt-2">
          <h3 className="text-[11px] font-black uppercase tracking-[0.2em] text-zinc-900 border-b-2 border-zinc-50 pb-3">
            Direction:
          </h3>
          <ul className="space-y-3.5">
            {product.usageSteps.map((step, idx) => (
              <li key={idx} className="flex gap-4 text-[11px] text-zinc-500 items-start">
                <span className="flex-shrink-0 w-6 h-6 bg-zinc-50 border border-zinc-100 rounded-full flex items-center justify-center font-bold text-[10px] text-zinc-400 mt-0.5">
                  {idx + 1}
                </span>
                <span className="leading-6 font-semibold">{step}</span>
              </li>
            ))}
          </ul>
        </div>
      )}

      <div className="space-y-6 py-8 border-y border-zinc-50">
        <div className="flex items-center gap-4">
          <QuantitySelector quantity={quantity} setQuantity={setQuantity} />
          <AddToBasketButton
            product={{
              id: product.id,
              name: product.name,
              price: product.price,
              image: product.images[0],
            }}
            quantity={quantity}
            variant="solid"
            className="flex-1 h-12 text-[12px] font-black rounded-lg shadow-xl shadow-pink-100 uppercase tracking-widest"
          />
        </div>

        <div className="flex flex-col gap-4">
          <p className="text-[10px] text-zinc-400 flex items-center gap-2 italic">
            Pay in 3 monthly interest-free payments.{' '}
            <span className="font-bold text-zinc-900 underline cursor-pointer hover:text-pink-500 transition-colors">
              Learn more
            </span>
          </p>

          <div className="flex items-center justify-between border-t border-zinc-50 pt-4">
            <div className="flex items-center gap-2 text-[10px] font-bold text-zinc-500 uppercase tracking-widest">
              <div className="flex text-pink-500 gap-0.5 tracking-tighter">
                {'★'.repeat(product.rating || 5)}
                {'☆'.repeat(5 - (product.rating || 5))}
              </div>
              <span>Google Reviews</span>
              <span className="text-zinc-300">|</span>
              <span className="hover:text-pink-500 cursor-pointer">
                Over {product.reviewCount || 0}+ Reviews
              </span>
            </div>

            {/* Social Share */}
            <div className="flex items-center gap-2">
              {[Facebook, Twitter, Instagram, Mail].map((Icon, i) => (
                <button
                  key={i}
                  className="w-8 h-8 rounded-full border border-zinc-100 flex items-center justify-center text-zinc-400 hover:text-white hover:bg-pink-500 hover:border-pink-500 transition-all"
                >
                  <Icon size={12} strokeWidth={2.5} />
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
