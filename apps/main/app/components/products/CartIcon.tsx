'use client';
import { ShoppingBag } from 'lucide-react';
import { useCart } from '@/app/hooks/useCart';
import Link from 'next/link';
import { useEffect, useState } from 'react';
import MiniCart from '@/app/components/cart/MiniCart';

export default function CartIcon() {
  const { getItemCount } = useCart();
  const [mounted, setMounted] = useState(false);

  // Tránh lỗi hydration trong Next.js khi dùng localStorage
  useEffect(() => {
    setMounted(true);
  }, []);

  const itemCount = mounted ? getItemCount() : 0;

  return (
    <div className="relative group">
      <Link
        href="/cart"
        className="flex items-center gap-2.5 cursor-pointer border-none bg-transparent p-0 outline-none decoration-none"
      >
        <span className="text-[10px] font-bold text-emerald/60 group-hover:text-emerald transition-colors uppercase tracking-[0.1em] hidden lg:block">
          Basket
        </span>
        <div className="relative flex items-center justify-center">
          <div className="p-1.5 text-emerald/80 group-hover:text-emerald transition-all duration-500 ease-in-out group-hover:scale-105">
            <ShoppingBag
              size={24}
              strokeWidth={1.2}
              className="transition-all duration-500 ease-in-out"
            />
          </div>
          {itemCount > 0 && (
            <span className="absolute -top-0.5 -right-1 bg-emerald text-[#fff9f3] text-[9px] font-bold h-4 w-4 flex items-center justify-center rounded-full shadow-sm ring-2 ring-[#fff9f3] transition-all duration-500 ease-in-out group-hover:bg-primary-pink group-hover:scale-110">
              {itemCount > 99 ? '99+' : itemCount}
            </span>
          )}
        </div>
      </Link>

      {/* MiniCart Dropdown */}
      <div className="absolute top-full right-0 mt-2 w-80 bg-white rounded-2xl shadow-2xl border border-[#eaddcf] opacity-0 invisible group-hover:opacity-100 group-hover:visible transition-all duration-300 transform origin-top-right scale-95 group-hover:scale-100 z-50 overflow-hidden">
        <div className="p-1">
          <MiniCart />
        </div>
      </div>
    </div>
  );
}
