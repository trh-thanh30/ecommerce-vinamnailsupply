'use client';
import { Heart, Loader2 } from 'lucide-react';
import { useWishlist } from '@/app/hooks/useWishlist';
import Link from 'next/link';
import { useEffect, useState } from 'react';
import { usePathname } from 'next/navigation';
import MiniWishlist from '@/app/components/wishlist/MiniWishlist';

export default function WishlistIcon() {
  const pathName = usePathname();
  const { getItemCount, isLoading } = useWishlist();
  const [mounted, setMounted] = useState(false);

  // Tránh lỗi hydration trong Next.js khi dùng localStorage
  useEffect(() => {
    setMounted(true);
  }, []);

  const itemCount = mounted ? getItemCount() : 0;

  return (
    <div className="relative group">
      <Link
        href="/wishlist"
        className="flex items-center gap-2.5 cursor-pointer border-none bg-transparent p-0 outline-none decoration-none"
        aria-label="View wishlist"
      >
        <span
          className={`text-xs font-semibold text-gray-900/60 group-hover:text-primary-400 transition-colors uppercase tracking-widest hidden lg:block  ${pathName === '/wishlist' && 'text-primary-400'}`}
        >
          Wishlist
        </span>
        <div className="relative flex items-center justify-center">
          <div className="p-1.5 text-gray-900/60 group-hover:text-primary-400 transition-all duration-500 ease-in-out group-hover:scale-105">
            <Heart
              size={22}
              strokeWidth={1.2}
              className={`transition-all duration-500 ease-in-out ${itemCount > 0 ? 'fill-primary-400 text-primary-400' : ''}   ${pathName === '/wishlist' && 'fill-primary-400 text-primary-400'}`}
            />
          </div>
          {mounted && isLoading ? (
            <span className="absolute -top-0.5 -right-1 bg-white text-primary-400 h-4 w-4 flex items-center justify-center rounded-full shadow-sm ring-1 ring-primary-100 animate-spin">
              <Loader2 size={10} strokeWidth={3} />
            </span>
          ) : (
            itemCount > 0 && (
              <span className="absolute -top-0.5 -right-1 bg-primary-400 text-white text-[9px] font-bold h-4 w-4 flex items-center justify-center rounded-full shadow-sm ring-2 ring-white transition-all duration-500 ease-in-out group-hover:bg-primary-400 group-hover:scale-110">
                {itemCount > 99 ? '99+' : itemCount}
              </span>
            )
          )}
        </div>
      </Link>

      {/* MiniWishlist Dropdown */}
      <div className="absolute top-full right-0 mt-2 w-120 bg-white rounded-sm shadow-xs border border-gray-100 opacity-0 invisible group-hover:opacity-100 group-hover:visible transition-all duration-300 transform origin-top-right scale-95 group-hover:scale-100 z-50 overflow-hidden">
        <div className="p-1">
          <MiniWishlist />
        </div>
      </div>
    </div>
  );
}
