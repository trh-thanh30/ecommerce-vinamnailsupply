import React from 'react';
import Link from 'next/link';
import { Heart, ArrowRight } from 'lucide-react';

export function EmptyWishlist() {
  return (
    <div className="bg-[#fff9f3] border-2 border-dashed border-gray-400 rounded-[3rem] p-16 md:p-24 flex flex-col items-center text-center animate-in zoom-in duration-700">
      <div className="relative mb-8 group">
        <div className="absolute -inset-4 bg-color-primary-500/5 rounded-full scale-0 group-hover:scale-100 transition-transform duration-700" />
        <div className="w-24 h-24 bg-white rounded-full shadow-xl shadow-color-primary-500/5 flex items-center justify-center relative">
          <Heart size={48} className="text-gray-900/20" />
        </div>
      </div>

      <h3 className="text-2xl font-bold text-gray-900 mb-3 tracking-tight">
        Your Wishlist is Empty
      </h3>
      <p className="text-gray-900/50 text-sm max-w-sm mb-10 leading-relaxed font-medium">
        Discover our collection of premium nail supplies and save your favorites here.
      </p>

      <Link
        href="/"
        className="group flex items-center gap-3 bg-color-primary-500 text-[#fff9f3] px-10 py-4 rounded-2xl font-black text-[11px] uppercase tracking-[0.2em] hover:bg-color-primary-500/90 shadow-xl shadow-color-primary-500/10 transition-all duration-300 active:scale-95"
      >
        Start Exploring
        <ArrowRight size={16} className="group-hover:translate-x-1 transition-transform" />
      </Link>
    </div>
  );
}
