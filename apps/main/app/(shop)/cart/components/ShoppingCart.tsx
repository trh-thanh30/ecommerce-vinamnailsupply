'use client';

import Image from 'next/image';
import Link from 'next/link';
import { X, Minus, Plus } from 'lucide-react';
import { useCart } from '@/app/hooks/useCart';

export default function ShoppingCart() {
  const { items, removeItem, updateQuantity } = useCart();

  return (
    <div className="bg-white p-4 md:p-6 lg:p-8 border border-zinc-100 shadow-sm h-full flex flex-col overflow-hidden">
      <div className="overflow-x-hidden overflow-y-auto flex-1 custom-scrollbar pr-2 md:pr-4">
        {/* Desktop Header */}
        <div className="hidden lg:flex items-center pb-4 border-b border-zinc-200 text-[11px] font-bold uppercase tracking-widest text-zinc-400 sticky top-0 bg-white z-10 mb-6 px-4">
          <div className="flex-1 min-w-[300px]">Product</div>
          <div className="w-24 text-center">Price</div>
          <div className="w-32 text-center">Quantity</div>
          <div className="w-24 text-center">Total</div>
          <div className="w-8"></div>
        </div>

        {/* Product List */}
        <div className="flex flex-col gap-3">
          {items.map((item, index) => (
            <div
              key={`${item.id}-${index}`}
              className="flex flex-col lg:flex-row items-start lg:items-center gap-4 lg:gap-0 border border-zinc-100 p-4 bg-white hover:border-zinc-200 transition-all group shadow-[0_2px_8px_-4px_rgba(0,0,0,0.05)]"
            >
              {/* Product Info (Desktop & Mobile) */}
              <div className="flex items-center gap-4 lg:flex-1 min-w-0 w-full relative">
                <div className="relative h-20 w-20 md:h-24 md:w-24 shrink-0 bg-white border border-zinc-100 p-1">
                  <Image
                    src={item.image || 'https://placehold.co/400x400?text=No+Image'}
                    alt={item.name}
                    fill
                    className="object-contain p-2"
                  />
                </div>

                <div className="flex-1 min-w-0 pr-6 lg:pr-4">
                  <Link
                    href={`/product/${item.id}`}
                    className="text-[13px] font-bold text-gray-900 hover:text-color-primary-400 transition-colors leading-tight block line-clamp-2 uppercase"
                  >
                    {item.name}
                  </Link>
                  <p className="text-[10px] font-bold text-zinc-400 mt-1 uppercase tracking-wider">
                    Category: <span className="text-zinc-500">Beauty & Care</span>
                  </p>

                  {/* Mobile Price */}
                  <div className="lg:hidden mt-2 text-xs text-zinc-500 font-bold">
                    Price:{' '}
                    <span className="text-gray-900 font-black">
                      £{(item.price || 0).toFixed(2)}
                    </span>
                  </div>
                </div>

                {/* Mobile Remove Button */}
                <button
                  onClick={() => removeItem(item.id)}
                  className="lg:hidden absolute top-0 right-0 p-1 text-zinc-300 hover:text-red-500 transition-colors"
                >
                  <X size={18} strokeWidth={2.5} />
                </button>
              </div>

              {/* Desktop Price */}
              <div className="hidden lg:flex w-24 justify-center">
                <span className="font-black text-gray-900 text-sm tracking-tight">
                  £{(item.price || 0).toFixed(2)}
                </span>
              </div>

              {/* Desktop Quantity Controls */}
              <div className="hidden lg:flex w-32 justify-center">
                <div className="flex items-center border border-zinc-200 h-8 bg-white">
                  <button
                    onClick={() => updateQuantity(item.id, item.quantity - 1)}
                    className="w-8 h-full flex items-center justify-center hover:bg-zinc-50 text-zinc-400 transition-colors border-r border-zinc-100"
                  >
                    <Minus size={10} strokeWidth={3} />
                  </button>
                  <span className="w-10 text-center font-bold text-zinc-900 text-xs">
                    {item.quantity}
                  </span>
                  <button
                    onClick={() => updateQuantity(item.id, item.quantity + 1)}
                    className="w-8 h-full flex items-center justify-center hover:bg-zinc-50 text-zinc-400 transition-colors border-l border-zinc-100"
                  >
                    <Plus size={10} strokeWidth={3} />
                  </button>
                </div>
              </div>

              {/* Mobile Actions: Quantity & Subtotal */}
              <div className="lg:hidden flex items-center justify-between w-full pt-3 border-t border-zinc-50">
                <div className="flex items-center border border-zinc-200 h-8 bg-white">
                  <button
                    onClick={() => updateQuantity(item.id, item.quantity - 1)}
                    className="w-8 h-full flex items-center justify-center hover:bg-zinc-50 text-zinc-400 transition-colors border-r border-zinc-100"
                  >
                    <Minus size={10} strokeWidth={3} />
                  </button>
                  <span className="w-10 text-center font-bold text-zinc-900 text-xs">
                    {item.quantity}
                  </span>
                  <button
                    onClick={() => updateQuantity(item.id, item.quantity + 1)}
                    className="w-8 h-full flex items-center justify-center hover:bg-zinc-50 text-zinc-400 transition-colors border-l border-zinc-100"
                  >
                    <Plus size={10} strokeWidth={3} />
                  </button>
                </div>
                <div className="text-right">
                  <div className="text-[9px] text-zinc-400 uppercase font-black tracking-widest mb-0.5">
                    Subtotal
                  </div>
                  <div className="font-black text-gray-900 text-sm">
                    £{((item.price || 0) * item.quantity).toFixed(2)}
                  </div>
                </div>
              </div>

              {/* Desktop Subtotal & Remove */}
              <div className="hidden lg:flex items-center justify-center w-24">
                <span className="font-black text-gray-900 text-sm tracking-tight">
                  £{((item.price || 0) * item.quantity).toFixed(2)}
                </span>
              </div>

              <div className="hidden lg:flex items-center justify-end w-8">
                <button
                  onClick={() => removeItem(item.id)}
                  className="text-zinc-300 hover:text-red-500 transition-colors"
                  title="Remove item"
                >
                  <X size={16} strokeWidth={2.5} />
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
