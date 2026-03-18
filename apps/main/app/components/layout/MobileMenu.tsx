'use client';

import { useState, useEffect } from 'react';
import { createPortal } from 'react-dom';
import Link from 'next/link';
import { Menu, X, ChevronRight, User, UserPlus } from 'lucide-react';
import { getCategoryUrl } from '@/lib/utils';
import SearchBar from '@/app/components/products/SearchBar';

export default function MobileMenu() {
  const [isOpen, setIsOpen] = useState(false);
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  // Prevent scrolling when menu is open
  useEffect(() => {
    if (isOpen) {
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = 'unset';
    }
    return () => {
      document.body.style.overflow = 'unset';
    };
  }, [isOpen]);

  const navLinks = [
    { href: '/new-product', label: 'NEW IN' },
    { href: getCategoryUrl('Nail Polish'), label: 'NAIL POLISH' },
    { href: getCategoryUrl('Gel Polish'), label: 'GEL POLISH' },
    { href: getCategoryUrl('Nails'), label: 'NAILS' },
    { href: '#', label: 'BRANDS' },
    { href: getCategoryUrl('Beauty'), label: 'BEAUTY' },
    { href: '#', label: 'SALE' },
  ];

  return (
    <div className="md:hidden order-first">
      {/* Hamburger Button */}
      <button
        onClick={() => setIsOpen(true)}
        className="p-2 text-gray-600 hover:text-pink-500 transition-colors"
        aria-label="Open Menu"
      >
        <Menu size={24} />
      </button>

      {/* Portal Content */}
      {mounted &&
        createPortal(
          <>
            {/* Overlay */}
            {isOpen && (
              <div
                className="fixed inset-0 bg-black/50 z-9999 transition-opacity duration-300"
                onClick={() => setIsOpen(false)}
              />
            )}

            {/* Side Menu */}
            <div
              className={`fixed top-0 left-0 bottom-0 w-[280px] bg-white z-10000 shadow-2xl transform transition-transform duration-300 ease-in-out ${
                isOpen ? 'translate-x-0' : '-translate-x-full'
              }`}
            >
              <div className="flex flex-col h-full">
                <div className="flex items-center justify-between p-4 border-b border-gray-100">
                  <span className="font-bold text-lg text-zinc-900">MENU</span>
                  <button
                    onClick={() => setIsOpen(false)}
                    className="p-2 text-gray-600 hover:text-pink-500 transition-colors"
                    aria-label="Close Menu"
                  >
                    <X size={24} />
                  </button>
                </div>

                <div className="p-4 border-b border-gray-100">
                  <SearchBar className="bg-gray-100" onClose={() => setIsOpen(false)} />
                </div>

                <nav className="flex-1 overflow-y-auto py-4">
                  <div className="px-6 mb-2">
                    <p className="text-xs font-bold text-gray-400 uppercase tracking-widest">
                      Categories
                    </p>
                  </div>
                  <ul className="space-y-1">
                    {navLinks.map((link) => (
                      <li key={link.label}>
                        <Link
                          href={link.href}
                          onClick={() => setIsOpen(false)}
                          className="flex items-center justify-between px-6 py-4 text-zinc-800 hover:bg-pink-50 hover:text-pink-600 transition-colors font-medium text-sm tracking-wide"
                        >
                          {link.label}
                          <ChevronRight size={16} className="text-gray-400" />
                        </Link>
                      </li>
                    ))}
                  </ul>

                  <div className="mt-6 pt-6 border-t border-gray-100 px-6">
                    <p className="text-xs font-bold text-gray-400 uppercase tracking-widest mb-4">
                      My Account
                    </p>
                    <div className="space-y-4">
                      <Link
                        href="/login"
                        onClick={() => setIsOpen(false)}
                        className="flex items-center gap-3 text-zinc-800 hover:text-pink-600 transition-colors font-medium text-sm tracking-wide uppercase"
                      >
                        <User size={20} className="text-gray-400" />
                        Sign In
                      </Link>
                      <Link
                        href="/register"
                        onClick={() => setIsOpen(false)}
                        className="flex items-center gap-3 text-zinc-800 hover:text-pink-600 transition-colors font-medium text-sm tracking-wide uppercase"
                      >
                        <UserPlus size={20} className="text-gray-400" />
                        Create Account
                      </Link>
                    </div>
                  </div>
                </nav>

                <div className="p-6 border-t border-gray-100 bg-gray-50">
                  <p className="text-xs text-gray-400 text-center uppercase tracking-widest font-semibold">
                    Ecommerce Supplies
                  </p>
                </div>
              </div>
            </div>
          </>,
          document.body,
        )}
    </div>
  );
}
