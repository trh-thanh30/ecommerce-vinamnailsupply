import { ArrowRight, Heart } from 'lucide-react';
import Link from 'next/link';

export function EmptyWishlist() {
  return (
    <div className="bg-primary-50 rounded-sm py-16 md:py-24 flex flex-col items-center text-center gap-8 animate-in zoom-in duration-700">
      <div className="relative mb-8 group">
        <div className="absolute -inset-4 bg-primary-500/5 rounded-full scale-0 group-hover:scale-100 transition-transform duration-700" />
        <div className="w-24 h-24 bg-white rounded-full shadow-xl shadow-primary-500/5 flex items-center justify-center relative">
          <Heart size={48} className="text-primary-400" />
        </div>
      </div>

      <h3 className="text-2xl font-semibold text-primary-400 mb-3 tracking-tight">
        Your Wishlist is Empty
      </h3>
      <p className="text-gray-900/50 text-sm md:max-w-sm max-w-full  leading-relaxed font-medium">
        Discover our collection of premium nail supplies and save your favorites here.
      </p>

      <Link
        href="/new-product"
        className="group flex items-center gap-3 bg-primary-400 text-primary-50 px-10 py-4 rounded-sm font-semibold text-sm uppercase tracking-[0.2em] hover:bg-primary-500/90 shadow-xl shadow-primary-500/10 transition-all duration-300 active:scale-95 cursor-pointer text-nowrap"
      >
        Start Exploring
        <ArrowRight size={16} className="group-hover:translate-x-1 transition-transform" />
      </Link>
    </div>
  );
}
