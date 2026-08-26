'use client';
import SearchBar from '@/app/components/products/SearchBar';
import UserMenu from '@/app/components/navigation/UserMenu';
import CartIcon from '@/app/components/products/CartIcon';
import WishlistIcon from '@/app/components/products/WishlistIcon';
import LogoHeader from './LogoHeader';
import MobileMenu from './MobileMenu';
import type { StorefrontSetting } from '@repo/shared';

export default function Header({
  isScrolled,
  initialStorefrontSetting,
}: {
  isScrolled?: boolean;
  initialStorefrontSetting?: StorefrontSetting;
}) {
  return (
    <header
      className={`relative z-50 transition-all duration-500 cubic-bezier(0.4, 0, 0.2, 1) ${
        isScrolled
          ? 'h-24 xl:h-18 bg-white/95 backdrop-blur-md shadow-xs border-b border-[#f2ede8]'
          : 'h-24 bg-white border-b border-[#f2ede8]'
      }`}
    >
      <div className="max-w-7xl mx-auto px-4 md:px-10 xl:px-8 h-full">
        <div className="grid grid-cols-3 xl:flex items-center xl:justify-between h-full gap-0 xl:gap-8 transition-all duration-500">
          {/* Left section - Mobile Menu (Visible until xl) */}
          <div className="flex items-center justify-start gap-4 xl:hidden">
            <MobileMenu initialStorefrontSetting={initialStorefrontSetting} />
            <SearchBar variant="icon" />
          </div>

          <div
            className={`flex items-center justify-center transition-all duration-500 cubic-bezier(0.4, 0, 0.2, 1) ${
              isScrolled
                ? 'scale-100 xl:scale-75 origin-center xl:origin-left'
                : 'scale-100 origin-center xl:origin-left'
            }`}
          >
            <LogoHeader />
          </div>

          {/* Desktop Search Bar (Visible from xl) */}
          <div className="hidden xl:flex flex-1 justify-center max-w-2xl px-4">
            <SearchBar
              className={`flex transition-all duration-500 ${isScrolled ? 'scale-[0.98]' : 'scale-100'}`}
            />
          </div>

          <div
            className={`flex items-center justify-end gap-4 transition-all duration-500 md:gap-6 xl:gap-4 ${
              isScrolled ? 'scale-100 xl:scale-95 origin-right' : 'scale-100 origin-right'
            }`}
          >
            <div className="hidden xl:flex items-center border-r border-gray-200 pr-4 h-6">
              <UserMenu />
            </div>
            <div className="flex items-center xl:border-r xl:border-gray-200 xl:pr-4 h-6">
              <WishlistIcon />
            </div>
            <div className="relative">
              <CartIcon />
            </div>
          </div>
        </div>
      </div>
    </header>
  );
}
