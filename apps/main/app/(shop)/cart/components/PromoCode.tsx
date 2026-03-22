'use client';

import React, { useState } from 'react';
import { Ticket } from 'lucide-react';

export default function PromoCode() {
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
    <div className="mt-8 pt-6 border-t border-zinc-100">
      <label
        htmlFor="promo-code"
        className="block text-zinc-500 mb-4 uppercase text-sm tracking-wider font-medium cursor-pointer"
      >
        Have a promo code?
      </label>

      <form onSubmit={handleApply} className="flex">
        <div className="relative flex-1">
          <Ticket className="absolute left-4 top-1/2 -translate-y-1/2 text-zinc-400" size={16} />
          <input
            id="promo-code"
            type="text"
            placeholder="CODE..."
            value={code}
            onChange={(e) => setCode(e.target.value)}
            className="w-full bg-zinc-50 border border-zinc-200 border-r-0 py-3 pl-11 pr-4 focus:outline-none focus:ring-1 focus:ring-inset focus:ring-zinc-900 transition-all text-sm uppercase tracking-widest placeholder:text-zinc-400 font-bold text-zinc-900"
          />
        </div>
        <button
          type="submit"
          disabled={!code || status === 'loading'}
          className="bg-zinc-900 text-white px-6 py-3 font-bold text-xs uppercase tracking-widest hover:bg-color-primary-500 transition-all disabled:opacity-50 disabled:cursor-not-allowed active:scale-95 cursor-pointer shadow-sm"
        >
          {status === 'loading' ? '...' : 'Apply'}
        </button>
      </form>

      {status === 'success' && (
        <p className="text-gray-900 text-xs font-bold mt-3 ml-1 uppercase tracking-widest animate-pulse">
          ✓ Applied!
        </p>
      )}
      {status === 'error' && (
        <p className="text-pink-600 text-xs font-bold mt-3 ml-1 uppercase tracking-widest animate-pulse">
          ✕ Invalid code
        </p>
      )}
    </div>
  );
}
