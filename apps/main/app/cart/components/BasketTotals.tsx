'use client';

import React from 'react';
import { useCart } from '@/app/hooks/useCart';
import ProcessToCheckoutButton from './ProcessToCheckoutButton';
import PromoCode from './PromoCode';

export default function BasketTotals() {
  const { getTotalPrice } = useCart();

  return (
    <div className="bg-white border-2 border-gray-100 rounded-2xl p-6">
      {/* Basket totals heading with bolder underline */}
      <h2 className="text-base text-zinc-900 mb-6 uppercase font-bold border-b-2 border-zinc-300 pb-3">
        Basket totals
      </h2>

      <div className="space-y-4">
        <div className="flex justify-between items-center text-xs">
          <span className="text-gray-900 uppercase tracking-wider">Subtotal</span>
          <span className="text-gray-900 font-bold">£{getTotalPrice().toFixed(2)}</span>
        </div>

        <div className="pt-4 border-t border-gray-100">
          <div className="flex justify-between items-start text-xs mb-3">
            <span className="text-gray-900 uppercase tracking-wider pt-0.5">Shipping</span>
            <div className="text-right">
              <p className="font-bold text-green-600 uppercase text-[10px]">Free Shipping</p>
              <p className="text-[10px] text-gray-400 font-medium mt-0.5">
                Shipping to United Kingdom
              </p>
            </div>
          </div>
          <button className="text-[10px] font-bold text-pink-600 uppercase underline hover:text-pink-700 transition-colors">
            Calculate shipping
          </button>
        </div>

        <div className="pt-5 border-t-2 border-gray-100">
          <div className="flex justify-between items-end">
            <span className="font-bold text-zinc-900 uppercase">Total</span>
            <div className="text-right">
              <span className="text-xl font-bold text-zinc-900 tracking-tight">
                £{getTotalPrice().toFixed(2)}
              </span>
              <p className="text-[9px] text-gray-400 font-medium mt-0.5">
                Includes £{(getTotalPrice() * 0.2).toFixed(2)} VAT
              </p>
            </div>
          </div>
        </div>

        <ProcessToCheckoutButton className="mt-8 w-full" />

        <PromoCode />
      </div>
    </div>
  );
}
