'use client';

import { Ticket } from 'lucide-react';
import React, { useState } from 'react';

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
        className="block text-primary-400 mb-4 uppercase text-base tracking-wider font-semibold cursor-pointer"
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
            className="w-full border border-zinc-200 outline-none border-r-0 py-3 pl-11 pr-4 transition-all text-sm uppercase tracking-widest placeholder:text-gray-400 font-medium text-gray-900"
          />
        </div>
        <button
          type="submit"
          disabled={!code || status === 'loading'}
          className="bg-primary-400 text-white px-6 py-3 font-semibold text-sm uppercase tracking-widest hover:bg-primary-500 transition-all disabled:opacity-50 disabled:cursor-not-allowed active:scale-95 cursor-pointer shadow-sm"
        >
          {status === 'loading' ? '...' : 'Apply'}
        </button>
      </form>

      {status === 'success' && (
        <p className="text-primary-400 text-sm font-medium mt-3 ml-1 uppercase tracking-widest animate-pulse">
          ✓ Applied!
        </p>
      )}
      {status === 'error' && (
        <p className="text-pink-600 text-sm font-medium mt-3 ml-1 uppercase tracking-widest animate-pulse">
          ✕ Invalid code
        </p>
      )}
    </div>
  );
}
