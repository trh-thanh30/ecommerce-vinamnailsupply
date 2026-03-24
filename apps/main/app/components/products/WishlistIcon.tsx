'use client';
import { Heart } from 'lucide-react';
import { useWishlist } from '@/app/hooks/useWishlist';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
export default function WishlistIcon() {
  const pathName = usePathname();
  const { getItemCount } = useWishlist();
  const itemCount = getItemCount();

  return (
    <div className="relative group flex items-center h-full">
      <Link
        href="/wishlist"
        className="flex items-center gap-2.5 cursor-pointer border-none bg-transparent p-0 outline-none decoration-none"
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
          {itemCount > 0 && (
            <span className="absolute -top-0.5 -right-1 bg-primary-400 text-white text-[9px] font-bold h-4 w-4 flex items-center justify-center rounded-full shadow-sm ring-2 ring-white transition-all duration-500 ease-in-out group-hover:bg-primary-400 group-hover:scale-110">
              {itemCount > 99 ? '99+' : itemCount}
            </span>
          )}
        </div>
      </Link>
    </div>
  );
}
