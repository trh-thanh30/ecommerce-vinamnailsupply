'use client';

import React from 'react';
import Image from 'next/image';
import { useCart } from '@/app/hooks/useCart';

export default function OrderReview() {
  const { items, selectedItemIds, getSelectedTotalPrice } = useCart();

  const selection = selectedItemIds === null ? items.map((i) => i.id) : selectedItemIds;
  const selectedItems = items.filter((item) => (selection || []).includes(item.id));
  const totalPrice = getSelectedTotalPrice();

  return (
    <div className="bg-white p-0 space-y-8 animate-in fade-in zoom-in-95 duration-700">
      <div className="flex items-center gap-4 mb-2">
        <h3 className="text-base lg:text-lg font-semibold text-gray-900 uppercase tracking-tight text-center w-full">
          Your Order
        </h3>
      </div>

      <div className="space-y-6">
        {/* Table Head */}
        <div className="flex justify-between pb-4 border-b border-zinc-200 text-xs font-medium uppercase tracking-widest text-zinc-400">
          <span>Product</span>
          <span>Subtotal</span>
        </div>

        {/* Product Items */}
        <div className="max-h-[400px] overflow-y-auto pr-2 space-y-4 custom-scrollbar">
          {selectedItems.map((item) => (
            <div key={item.id} className="flex justify-between items-start gap-4 py-2 group">
              <div className="flex gap-4">
                <div className="relative w-16 h-16 bg-white border border-zinc-100 overflow-hidden shrink-0 group-hover:border-zinc-200 transition-colors duration-300">
                  <Image
                    src={item.image || 'https://placehold.co/200x200?text=No+Image'}
                    alt={item.name}
                    fill
                    className="object-contain p-2 group-hover:scale-110 transition-transform duration-500"
                  />
                  <div className="absolute top-0 right-0 bg-primary-500 text-white text-[10px] font-bold px-1.5 py-0.5">
                    ×{item.quantity}
                  </div>
                </div>
                <div className="space-y-1">
                  <p className="text-xs font-semibold text-gray-900 leading-tight group-hover:text-primary-400 transition-colors duration-300 line-clamp-2 uppercase">
                    {item.name}
                  </p>
                  <p className="text-xs text-zinc-400 uppercase tracking-wider font-medium">
                    Qty: {item.quantity}
                  </p>
                </div>
              </div>
              <span className="text-base font-semibold text-gray-900">
                £{(item.price * item.quantity).toFixed(2)}
              </span>
            </div>
          ))}
        </div>

        {/* Summary Totals */}
        <div className="space-y-4 pt-6 border-t border-zinc-100">
          <div className="flex justify-between text-xs font-medium text-zinc-500 uppercase tracking-widest">
            <span>Subtotal</span>
            <span className="text-base font-semibold text-gray-900">£{totalPrice.toFixed(2)}</span>
          </div>

          <div className="flex justify-between items-start text-xs pt-4 border-t border-zinc-50">
            <span className="font-medium text-zinc-500 uppercase tracking-widest">Shipping</span>
            <div className="text-right">
              <p className="text-gray-900 font-medium uppercase text-[11px] tracking-widest bg-zinc-50 px-2 py-0.5 inline-block border border-zinc-100">
                Free Shipping
              </p>
              <p className="text-[11px] text-zinc-400 font-medium mt-1 uppercase tracking-tight">
                to United Kingdom
              </p>
            </div>
          </div>

          <div className="flex justify-between items-end pt-6 border-t border-zinc-100">
            <span className="text-2xl font-semibold text-zinc-900 uppercase tracking-widest">
              Total
            </span>
            <div className="text-right">
              <p className="text-4xl font-medium text-primary-400 tracking-tight">
                £{totalPrice.toFixed(2)}
              </p>
              <p className="text-xs text-zinc-400 font-medium uppercase tracking-wider mt-2">
                Includes £{(totalPrice * 0.2).toFixed(2)} VAT
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
