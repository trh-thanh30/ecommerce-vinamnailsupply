'use client';

import React, { useState } from 'react';
import { Ticket } from 'lucide-react';
import { useCart } from '@/app/hooks/useCart';
import ProcessToCheckoutButton from './ProcessToCheckoutButton';

export default function BasketTotals() {
  const { getTotalPrice } = useCart();
  const [code, setCode] = useState('');
  const [status, setStatus] = useState<'idle' | 'loading' | 'success' | 'error'>('idle');

  const handleApply = (e: React.FormEvent) => {
    e.preventDefault();
    if (!code) return;

    setStatus('loading');
    setTimeout(() => {
      if (code.toUpperCase() === 'HELLO') {
        setStatus('success');
      } else {
        setStatus('error');
      }
    }, 1000);
  };

  return (
    <div className="bg-white border-2 border-gray-100 rounded-2xl p-6">
      {/* Basket totals heading with bolder underline */}
      <h2 className="text-base text-zinc-900 mb-6 uppercase font-bold border-b-2 border-zinc-300 pb-3">
        Basket totals
      </h2>

      <div className="space-y-4">
        <div className="flex justify-between items-center text-xs">
          <span className="text-gray-900 font-bold uppercase tracking-wider">Subtotal</span>
          <span className="text-gray-900 font-bold">£{getTotalPrice().toFixed(2)}</span>
        </div>

        <div className="pt-4 border-t border-gray-100">
          <div className="flex justify-between items-start text-xs mb-3">
            <span className="text-zinc-900 uppercase tracking-wider pt-0.5">Shipping</span>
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
            <span className="text-sm font-bold text-zinc-900 uppercase">Total</span>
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

        {/* Promo Code Section integrated inside */}
        <div className="mt-8 pt-2">
          <h3 className="text-[11px] text-zinc-900 mb-4 uppercase font-bold border-b-2 border-zinc-300 pb-2 tracking-[0.1em]">
            Have a promo code?
          </h3>

          <form onSubmit={handleApply} className="flex gap-2">
            <div className="relative flex-1">
              <Ticket
                className="absolute left-4 top-1/2 -translate-y-1/2 text-zinc-300"
                size={16}
              />
              <input
                type="text"
                placeholder="CODE..."
                value={code}
                onChange={(e) => setCode(e.target.value)}
                className="w-full bg-zinc-50 border border-zinc-100 py-2.5 pl-10 pr-3 rounded-none focus:outline-none focus:ring-1 focus:ring-pink-500 transition-all text-[11px] font-bold uppercase tracking-widest placeholder:text-zinc-300"
              />
            </div>
            <button
              type="submit"
              disabled={status === 'loading'}
              className="bg-white text-[var(--primary-color)] px-4 py-2 border-2 border-solid border-primary-pink rounded-none font-black text-[10px] uppercase tracking-widest hover:bg-[var(--primary-color)] hover:text-white transition-all disabled:opacity-50 active:scale-95 cursor-pointer"
            >
              {status === 'loading' ? '...' : 'Apply'}
            </button>
          </form>

          {status === 'success' && (
            <p className="text-green-600 text-[9px] font-black mt-2 ml-1 uppercase tracking-widest animate-pulse">
              ✓ Applied!
            </p>
          )}
          {status === 'error' && (
            <p className="text-red-500 text-[9px] font-black mt-2 ml-1 uppercase tracking-widest">
              ✕ Invalid code
            </p>
          )}
        </div>
      </div>
    </div>
  );
}
