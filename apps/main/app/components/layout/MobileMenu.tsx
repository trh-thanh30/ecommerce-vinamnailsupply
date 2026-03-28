'use client';

import { useState, useEffect } from 'react';
import { createPortal } from 'react-dom';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { ChevronDown, Menu, X, User, UserPlus } from 'lucide-react';
import SearchBar from '@/app/components/products/SearchBar';
import { cn } from '@/lib/utils';
import { useCategoryTree } from '@/app/hooks/useCategory';
import { type Category } from '@repo/shared';

export default function MobileMenu() {
  const [isOpen, setIsOpen] = useState(false);
  const [mounted, setMounted] = useState(false);
  const [expandedCats, setExpandedCats] = useState<Record<string, boolean>>({});
  const pathname = usePathname();

  const { data: categories } = useCategoryTree();

  useEffect(() => {
    setMounted(true);
  }, []);

  const toggleExpand = (id: string, e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setExpandedCats((prev) => ({
      ...prev,
      [id]: !prev[id],
    }));
  };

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

  const renderCategoryLink = (cat: Category, depth = 0) => {
    const hasChildren = cat.children && cat.children.length > 0;
    const isExpanded = expandedCats[cat.id];
    const isPathActive = pathname === `/product-category/${cat.slug}`;

    return (
      <li key={cat.id} className="w-full">
        <div className="flex items-center justify-between border-b border-gray-50">
          <Link
            href={`/product-category/${cat.slug}`}
            onClick={() => setIsOpen(false)}
            className={cn(
              'flex-1 py-4 transition-colors font-medium text-sm tracking-wide',
              isPathActive
                ? 'text-primary-500 bg-primary-50/10'
                : 'text-zinc-800 hover:text-gray-900',
              depth === 0 ? 'px-6' : depth === 1 ? 'pl-10 pr-6' : 'pl-14 pr-6',
            )}
          >
            {cat.name}
          </Link>
          {hasChildren && (
            <button
              onClick={(e) => toggleExpand(cat.id, e)}
              className="p-4 text-gray-400 hover:text-gray-900 transition-colors"
            >
              <ChevronDown
                size={18}
                className={cn('transition-transform duration-200', isExpanded && 'rotate-180')}
              />
            </button>
          )}
        </div>
        {hasChildren && isExpanded && (
          <ul className="bg-zinc-50/50 animate-in slide-in-from-top-1 duration-200">
            {cat.children!.map((child) => renderCategoryLink(child, depth + 1))}
          </ul>
        )}
      </li>
    );
  };

  return (
    <div className="md:hidden order-first">
      {/* Hamburger Button */}
      <button
        onClick={() => setIsOpen(true)}
        className="p-2 text-gray-600 hover:text-gray-900 transition-colors"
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
                className="fixed inset-0 bg-black/50 z-100 transition-opacity duration-300"
                onClick={() => setIsOpen(false)}
              />
            )}

            {/* Side Menu */}
            <div
              className={`fixed top-0 left-0 bottom-0 w-[86%] bg-white z-101 shadow-2xl transform transition-transform duration-300 ease-in-out ${
                isOpen ? 'translate-x-0' : '-translate-x-full'
              }`}
            >
              <div className="flex flex-col h-full">
                <div className="flex items-center justify-between p-4 border-b border-gray-100">
                  <span className="font-bold text-lg text-zinc-900 tracking-tight">MENU</span>
                  <button
                    onClick={() => setIsOpen(false)}
                    className="p-2 text-gray-600 hover:text-gray-900 transition-colors"
                    aria-label="Close Menu"
                  >
                    <X size={24} />
                  </button>
                </div>

                <div className="p-4 border-b border-gray-100">
                  <SearchBar className="bg-gray-50 border-none" onClose={() => setIsOpen(false)} />
                </div>

                <nav className="flex-1 overflow-y-auto pt-4 pb-10">
                  <div className="px-6 mb-4">
                    <p className="text-[10px] font-bold text-zinc-400 uppercase tracking-[0.2em]">
                      Explore Categories
                    </p>
                  </div>

                  <ul className="flex flex-col">
                    {/* Fixed links at top */}
                    <li>
                      <Link
                        href="/new-product"
                        onClick={() => setIsOpen(false)}
                        className="flex items-center px-6 py-4 text-gray-900 font-bold text-sm tracking-wide border-b border-gray-50"
                      >
                        NEW IN
                      </Link>
                    </li>

                    {/* Dynamic categories tree */}
                    {categories?.filter((c) => c.is_active).map((cat) => renderCategoryLink(cat))}

                    {/* Fixed links at bottom */}
                    <li>
                      <Link
                        href="/brands"
                        onClick={() => setIsOpen(false)}
                        className="flex items-center px-6 py-4 text-zinc-800 hover:text-gray-900 font-medium text-sm tracking-wide border-b border-gray-50"
                      >
                        BRANDS
                      </Link>
                    </li>
                    <li>
                      <Link
                        href="/sale"
                        onClick={() => setIsOpen(false)}
                        className="flex items-center px-6 py-4 text-pink-600 font-bold text-sm tracking-wide border-b border-gray-50"
                      >
                        SALE
                      </Link>
                    </li>
                  </ul>

                  <div className="mt-8 pt-8 border-t border-gray-100 px-6">
                    <p className="text-[10px] font-bold text-zinc-400 uppercase tracking-[0.2em] mb-6">
                      My Account
                    </p>
                    <div className="space-y-5">
                      <Link
                        href="/login"
                        onClick={() => setIsOpen(false)}
                        className="flex items-center gap-4 text-zinc-800 hover:text-gray-900 transition-colors font-semibold text-sm uppercase tracking-wide"
                      >
                        <div className="w-10 h-10 rounded-full bg-zinc-50 flex items-center justify-center text-zinc-400 group-hover:text-gray-900 transition-colors">
                          <User size={20} />
                        </div>
                        Sign In
                      </Link>
                      <Link
                        href="/register"
                        onClick={() => setIsOpen(false)}
                        className="flex items-center gap-4 text-zinc-800 hover:text-gray-900 transition-colors font-semibold text-sm uppercase tracking-wide"
                      >
                        <div className="w-10 h-10 rounded-full bg-zinc-50 flex items-center justify-center text-zinc-400">
                          <UserPlus size={20} />
                        </div>
                        Create Account
                      </Link>
                    </div>
                  </div>
                </nav>

                <div className="p-6 border-t border-gray-100 bg-zinc-50 mt-auto">
                  <p className="text-[10px] text-zinc-400 text-center uppercase tracking-[0.2em] font-bold">
                    Hollywood Nails Supply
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
