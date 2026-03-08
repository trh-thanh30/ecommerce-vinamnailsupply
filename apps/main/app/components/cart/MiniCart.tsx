'use client';

import Image from 'next/image';
import Link from 'next/link';
import { useCart } from '@/app/hooks/useCart';
import { X } from 'lucide-react';

export default function MiniCart() {
  const { items, getTotalPrice, removeItem } = useCart();

  if (items.length === 0) {
    return (
      <div className="p-4 text-center">
        <p className="text-gray-500 text-sm">Your basket is empty</p>
      </div>
    );
  }

  return (
    <div className="flex flex-col max-h-[400px]">
      <div className="overflow-y-auto flex-1 custom-scrollbar">
        {items.map((item) => (
          <div
            key={item.id}
            className="group/item flex gap-3 p-3 border-b border-gray-100 last:border-0 hover:bg-gray-50 transition-colors relative"
          >
            <div className="relative h-12 w-12 flex-shrink-0 bg-white border border-gray-100 rounded overflow-hidden">
              <Image
                src={item.image || 'https://placehold.co/100x100?text=No+Image'}
                alt={item.name}
                fill
                className="object-contain p-1"
              />
            </div>
            <div className="flex flex-col flex-1 min-w-0">
              <div className="flex justify-between items-start gap-2">
                <Link
                  href={`/product/${item.id}`}
                  className="text-[11px] font-medium text-zinc-900 hover:text-pink-600 transition-colors truncate"
                >
                  {item.name}
                </Link>
                <button
                  onClick={() => removeItem(item.id)}
                  className="p-1 rounded-full hover:bg-zinc-200 text-zinc-400 hover:text-red-500 transition-all cursor-pointer opacity-0 group-hover/item:opacity-100"
                  aria-label="Remove item"
                >
                  <X size={12} />
                </button>
              </div>
              <div className="flex justify-between items-center mt-1">
                <span className="text-[10px] text-gray-400">Qty: {item.quantity}</span>
                <span className="text-[11px] font-bold text-zinc-900">
                  £{(item.price || 0).toFixed(2)}
                </span>
              </div>
            </div>
          </div>
        ))}
      </div>

      <div className="p-3 bg-gray-50 border-t border-gray-100">
        <div className="flex justify-between items-center mb-3">
          <span className="text-[10px] font-bold uppercase tracking-wider text-gray-400">
            Total
          </span>
          <span className="text-sm font-bold text-zinc-900">£{getTotalPrice().toFixed(2)}</span>
        </div>
        <div className="flex gap-2">
          <Link
            href="/cart"
            className="flex-1 bg-white border border-zinc-900 text-zinc-900 text-[10px] font-bold uppercase py-2 px-4 rounded text-center hover:bg-zinc-900 hover:text-white transition-all"
          >
            View Basket
          </Link>
          <Link
            href="/checkout"
            className="flex-1 bg-zinc-900 text-white text-[10px] font-bold uppercase py-2 px-4 rounded text-center hover:bg-zinc-800 transition-all"
          >
            Checkout
          </Link>
        </div>
      </div>
    </div>
  );
}
