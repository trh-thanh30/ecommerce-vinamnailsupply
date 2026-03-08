'use client';
import { useState, useEffect } from 'react';
import SearchBar from '../products/SearchBar';
import UserMenu from '../navigation/UserMenu';
import CartIcon from '../products/CartIcon';
import LogoHeader from './LogoHeader';
import MobileMenu from './MobileMenu';

export default function Header({ isScrolled }: { isScrolled?: boolean }) {
  return (
    <header
      className={`sticky top-0 z-50 transition-all duration-500 cubic-bezier(0.4, 0, 0.2, 1) ${
        isScrolled
          ? 'h-14 bg-white/90 backdrop-blur-md shadow-sm border-b-0'
          : 'h-20 bg-white border-b-gray-100'
      }`}
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-full">
        <div className="flex items-center justify-between h-full gap-4 md:gap-8 transition-all duration-500 cubic-bezier(0.4, 0, 0.2, 1)">
          {/*Mobile Menu Button*/}
          <MobileMenu />

          {/*Logo*/}
          <div
            className={`transition-all duration-500 cubic-bezier(0.4, 0, 0.2, 1) ${isScrolled ? 'scale-90 origin-left' : 'scale-100 origin-left'}`}
          >
            <LogoHeader />
          </div>

          {/*Search Bar*/}
          <div className="hidden md:flex flex-1 justify-center max-w-3xl">
            <SearchBar
              className={`flex transition-all duration-500 cubic-bezier(0.4, 0, 0.2, 1) ${isScrolled ? 'scale-[0.98] opacity-90' : 'scale-100 opacity-100'}`}
            />
          </div>

          {/*User Menu & Cart*/}
          <div
            className={`flex items-center transition-all duration-500 ${isScrolled ? 'scale-90 origin-right' : 'scale-100 origin-right'}`}
          >
            <div className="flex items-center divide-x divide-gray-200">
              <div className="hidden md:flex items-center pr-2 sm:pr-4">
                <UserMenu />
              </div>
              <div className="pl-2 sm:pl-4">
                <CartIcon />
              </div>
            </div>
          </div>
        </div>
      </div>
      {isScrolled && (
        <div className="absolute bottom-0 left-0 right-0 h-px bg-gray-100 opacity-50" />
      )}
    </header>
  );
}
