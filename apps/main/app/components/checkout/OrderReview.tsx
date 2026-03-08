'use client';

import React from 'react';
import Image from 'next/image';
import { useCart } from '@/app/hooks/useCart';
import { cn } from '@/lib/utils';

export default function OrderReview() {
  const { items, getTotalPrice } = useCart();

  return (
    <div className="bg-white p-0 space-y-8 animate-in fade-in zoom-in-95 duration-700">
      <div className="flex items-center gap-4 mb-2">
        <h3 className="text-xl font-bold text-zinc-900 uppercase tracking-wider text-center w-full">
          Your Order
        </h3>
      </div>

      <div className="space-y-6">
        {/* Table Head */}
        <div className="flex justify-between pb-4 border-b border-zinc-100 text-[11px] font-bold uppercase tracking-wider text-gray-400">
          <span>Product</span>
          <span>Subtotal</span>
        </div>

        {/* Product Items */}
        <div className="max-h-[400px] overflow-y-auto pr-2 space-y-4 custom-scrollbar">
          {items.map((item) => (
            <div key={item.id} className="flex justify-between items-start gap-4 py-2 group">
              <div className="flex gap-4">
                <div className="relative w-16 h-16 bg-zinc-50 rounded-2xl border border-zinc-100 overflow-hidden flex-shrink-0 group-hover:border-pink-200 transition-colors duration-300">
                  <Image
                    src={item.image || 'https://placehold.co/200x200?text=No+Image'}
                    alt={item.name}
                    fill
                    className="object-contain p-2 group-hover:scale-110 transition-transform duration-500"
                  />
                  <div className="absolute top-0 right-0 bg-pink-600 text-white text-[10px] font-bold px-1.5 py-0.5 rounded-bl-lg">
                    ×{item.quantity}
                  </div>
                </div>
                <div className="space-y-1">
                  <p className="text-sm font-bold text-zinc-900 leading-tight group-hover:text-pink-600 transition-colors duration-300 line-clamp-2">
                    {item.name}
                  </p>
                  <p className="text-[10px] text-gray-400 uppercase tracking-wider font-medium">
                    Qty: {item.quantity}
                  </p>
                </div>
              </div>
              <span className="text-sm font-bold text-zinc-900">
                £{(item.price * item.quantity).toFixed(2)}
              </span>
            </div>
          ))}
        </div>

        {/* Summary Totals */}
        <div className="space-y-4 pt-6 border-t border-zinc-100">
          <div className="flex justify-between text-sm font-bold text-gray-500 uppercase tracking-tight">
            <span>Subtotal</span>
            <span className="text-zinc-900">£{getTotalPrice().toFixed(2)}</span>
          </div>

          <div className="flex justify-between items-start text-sm pt-4 border-t border-zinc-50">
            <span className="font-bold text-gray-500 uppercase tracking-tight">Shipping</span>
            <div className="text-right">
              <p className="text-green-600 font-bold uppercase text-[11px] tracking-widest bg-green-50 px-2 py-0.5 rounded-full inline-block">
                Free Shipping
              </p>
              <p className="text-[10px] text-gray-400 font-medium mt-1 uppercase tracking-tight">
                to United Kingdom
              </p>
            </div>
          </div>

          <div className="flex justify-between items-end pt-6 border-t border-zinc-100">
            <span className="text-xl font-bold text-zinc-900 uppercase tracking-tight">Total</span>
            <div className="text-right">
              <p className="text-3xl font-bold text-zinc-900 tracking-tight">
                £{getTotalPrice().toFixed(2)}
              </p>
              <p className="text-[10px] text-gray-400 font-medium uppercase tracking-tight mt-1">
                Includes £{(getTotalPrice() * 0.2).toFixed(2)} VAT
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
