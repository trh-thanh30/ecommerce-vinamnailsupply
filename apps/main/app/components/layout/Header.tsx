'use client';
import SearchBar from '@/app/components/products/SearchBar';
import UserMenu from '@/app/components/navigation/UserMenu';
import CartIcon from '@/app/components/products/CartIcon';
import WishlistIcon from '@/app/components/products/WishlistIcon';
import LogoHeader from './LogoHeader';
import MobileMenu from './MobileMenu';

export default function Header({ isScrolled }: { isScrolled?: boolean }) {
  return (
    <header
      className={`sticky top-0 z-50 transition-all duration-500 cubic-bezier(0.4, 0, 0.2, 1) ${
        isScrolled
          ? 'h-16 bg-white/95 backdrop-blur-md shadow-xs border-b border-[#f2ede8]'
          : 'h-24 bg-white border-b border-[#f2ede8]'
      }`}
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-full">
        <div className="flex items-center justify-between h-full gap-4 md:gap-8 transition-all duration-500">
          {/* Left section - Mobile Menu */}
          <div className="flex-1 flex items-center md:hidden">
            <MobileMenu />
          </div>

          <div
            className={`transition-all duration-500 cubic-bezier(0.4, 0, 0.2, 1) ${
              isScrolled
                ? 'scale-90 origin-center md:origin-left'
                : 'scale-105 origin-center md:origin-left'
            }`}
          >
            <LogoHeader logoUrl="./logo_pink.png" />
          </div>

          <div className="hidden md:flex flex-1 justify-center max-w-2xl px-4">
            <SearchBar
              className={`flex transition-all duration-500 ${
                isScrolled ? 'scale-[0.98]' : 'scale-100'
              }`}
            />
          </div>

          <div
            className={`flex-1 md:flex-none flex items-center justify-end transition-all duration-500 ${
              isScrolled ? 'scale-95 origin-right' : 'scale-100 origin-right'
            }`}
          >
            <div className="flex items-center space-x-2 md:space-x-4">
              <div className="hidden md:flex items-center border-r border-gray-200 pr-4 h-6">
                <UserMenu />
              </div>
              <div className="hidden md:flex items-center border-r border-gray-200 pr-4 h-6">
                <WishlistIcon />
              </div>
              <div className="relative">
                <CartIcon />
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* {isScrolled && (
        <div className="absolute bottom-0 left-0 right-0 h-0.5 bg-linear-to-r from-transparent via-color-primary-500 to-transparent opacity-30" />
      )} */}
    </header>
  );
}
