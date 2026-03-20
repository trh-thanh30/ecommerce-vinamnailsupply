'use client';
import { Heart } from 'lucide-react';
import { useWishlist } from '@/app/hooks/useWishlist';
import Link from 'next/link';
import { useEffect, useState } from 'react';
import { useAuthStore } from '@/app/(shop)/store/useAuthStore';

export default function WishlistIcon() {
  const { getItemCount } = useWishlist();
  const { isAuthenticated } = useAuthStore();
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  // Ẩn nếu đã đăng nhập (vì người dùng đã có thể truy cập qua UserMenu)
  if (!mounted || isAuthenticated) return null;

  const itemCount = getItemCount();

  return (
    <div className="relative group flex items-center h-full">
      <Link
        href="/wishlist"
        className="flex items-center gap-2.5 cursor-pointer border-none bg-transparent p-0 outline-none decoration-none"
      >
        <span className="text-[10px] font-bold text-emerald/60 group-hover:text-emerald transition-colors uppercase tracking-widest hidden lg:block">
          Wishlist
        </span>
        <div className="relative flex items-center justify-center">
          <div className="p-1.5 text-emerald/80 group-hover:text-emerald transition-all duration-500 ease-in-out group-hover:scale-105">
            <Heart
              size={24}
              strokeWidth={1.2}
              className={`transition-all duration-500 ease-in-out ${itemCount > 0 ? 'fill-emerald/10 text-emerald' : ''}`}
            />
          </div>
          {itemCount > 0 && (
            <span className="absolute -top-0.5 -right-1 bg-emerald text-[#fff9f3] text-[9px] font-bold h-4 w-4 flex items-center justify-center rounded-full shadow-sm ring-2 ring-[#fff9f3] transition-all duration-500 ease-in-out group-hover:bg-primary-pink group-hover:scale-110">
              {itemCount > 99 ? '99+' : itemCount}
            </span>
          )}
        </div>
      </Link>
      <div className="hidden md:block w-px h-6 bg-[#eaddcf]/50 ml-4 mr-1"></div>
    </div>
  );
}
