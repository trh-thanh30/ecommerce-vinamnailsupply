'use client';

import { useState, useEffect } from 'react';
import { createPortal } from 'react-dom';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  ChevronDown,
  Menu,
  X,
  LogOut,
  UserCircle,
  Package,
  Star,
  Settings,
  MapPin,
  Bell,
} from 'lucide-react';
import Image from 'next/image';
import SearchBar from '@/app/components/products/SearchBar';
import { cn } from '@/lib/utils';
import { useCategoryTree } from '@/app/hooks/useCategory';
import { type Category } from '@repo/shared';
import { useAuthStore } from '@/app/(shop)/store/useAuthStore';
import { useAuth } from '@/app/hooks/useAuth';
import { useBrands } from '@/app/hooks/useBrand';
import { useStorefrontSetting } from '@/app/hooks/useStorefrontSetting';

export default function MobileMenu() {
  const [isOpen, setIsOpen] = useState(false);
  const [mounted, setMounted] = useState(false);
  const [expandedCats, setExpandedCats] = useState<Record<string, boolean>>({});
  const [isAuthExpanded, setIsAuthExpanded] = useState(false);
  const pathname = usePathname();

  const { data: categories } = useCategoryTree();
  const { data: storefrontSetting } = useStorefrontSetting();
  const { data: brandsRes, isLoading: brandsLoading } = useBrands({
    limit: 10,
    sort_by: 'name',
    sort: 'asc',
  });
  const brands = brandsRes?.data || [];
  const { user, isAuthenticated } = useAuthStore();
  const { logout } = useAuth();

  const userName = user?.full_name || user?.username || 'User';
  const userInitials = userName
    .split(' ')
    .map((n: string) => n[0])
    .join('')
    .toUpperCase();
  const selectedCategoryIds = storefrontSetting?.header_category_ids ?? [];
  const menuCategories = selectedCategoryIds.length
    ? getSelectedNavigationCategories(categories || [], selectedCategoryIds).filter(
        isVisibleCategory,
      )
    : (categories || []).filter(isVisibleCategory);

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
              'flex-1 py-4 transition-colors font-medium text-xs sm:text-sm tracking-wide min-w-0',
              isPathActive
                ? 'text-primary-500 bg-primary-50/10'
                : 'text-zinc-800 hover:text-gray-900',
              depth === 0 ? 'px-6' : depth === 1 ? 'pl-10 pr-6' : 'pl-14 pr-6',
            )}
          >
            <span className="truncate">{cat.name}</span>
          </Link>
          {hasChildren && (
            <button
              onClick={(e) => toggleExpand(cat.id, e)}
              aria-label={`${isExpanded ? 'Collapse' : 'Expand'} ${cat.name}`}
              aria-expanded={isExpanded}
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
    <div className="xl:hidden order-first">
      {/* Hamburger Button */}
      <button
        onClick={() => setIsOpen(true)}
        className="p-1.5 text-gray-900/60 transition-all duration-500 ease-in-out hover:scale-105 hover:text-primary-400"
        aria-label="Open Menu"
      >
        <Menu size={22} strokeWidth={1.2} />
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
                <div className="relative overflow-hidden">
                  {/* Pink blurred glow */}
                  <div className="absolute -top-6 -right-6 w-24 h-24 bg-primary-300/20 rounded-full blur-2xl pointer-events-none" />
                  <div className="absolute -bottom-4 -left-4 w-16 h-16 bg-primary-200/15 rounded-full blur-xl pointer-events-none" />

                  <div className="relative flex items-center justify-between px-5 py-3 bg-linear-to-r from-primary-50/60 to-white border-b border-primary-100/50">
                    <div className="flex items-center gap-3">
                      <Image
                        src="/logo_pink_64.png"
                        alt="Moonshine Logo"
                        width={64}
                        height={64}
                        className="object-contain mix-blend-multiply"
                      />
                      <div>
                        <span className="block font-semibold text-base tracking-[0.15em] uppercase text-primary-500 leading-tight">
                          Moonshine
                        </span>
                        <span className="block text-[10px] font-medium text-zinc-400 tracking-[0.25em] uppercase mt-0.5">
                          Nail &amp; Beauty
                        </span>
                      </div>
                    </div>

                    <button
                      onClick={() => setIsOpen(false)}
                      className="w-9 h-9 flex items-center justify-center rounded-full border border-primary-200 text-primary-400 hover:bg-primary-500 hover:text-white hover:border-primary-500 transition-all duration-200 shadow-sm"
                      aria-label="Close Menu"
                    >
                      <X size={16} strokeWidth={2.5} />
                    </button>
                  </div>
                </div>

                <div className="p-4 border-b border-gray-100 overflow-x-hidden">
                  <SearchBar
                    className="bg-gray-50 border-none w-full"
                    onClose={() => setIsOpen(false)}
                  />
                </div>

                <nav className="flex-1 overflow-y-auto pb-10">
                  {/* Auth Section at Top */}
                  <div className="mb-6 border-b border-gray-100 bg-zinc-50/50">
                    {isAuthenticated ? (
                      <div className="px-6 py-10 bg-linear-to-b from-primary-50/30 to-transparent border-b border-gray-100">
                        <button
                          onClick={() => setIsAuthExpanded(!isAuthExpanded)}
                          className="w-full flex flex-col items-center text-center outline-none group"
                          aria-label={
                            isAuthExpanded ? 'Collapse account menu' : 'Expand account menu'
                          }
                          aria-expanded={isAuthExpanded}
                        >
                          <div className="relative mb-4">
                            <div className="w-20 h-20 rounded-full bg-white flex items-center justify-center text-primary-500 font-bold text-2xl uppercase tracking-widest shrink-0 border-2 border-primary-100 shadow-sm transition-transform duration-300 group-hover:scale-105 group-hover:border-primary-400">
                              {user?.avatar_url ? (
                                // eslint-disable-next-line @next/next/no-img-element
                                <img
                                  src={user.avatar_url}
                                  alt={userName}
                                  className="w-full h-full rounded-full object-cover"
                                />
                              ) : (
                                userInitials
                              )}
                            </div>
                            <div className="absolute -bottom-1 -right-1 w-7 h-7 bg-primary-400 rounded-full flex items-center justify-center text-white border-2 border-white shadow-sm">
                              <ChevronDown
                                size={14}
                                className={cn(
                                  'transition-transform duration-300 ease-in-out',
                                  isAuthExpanded && 'rotate-180',
                                )}
                              />
                            </div>
                          </div>

                          <div className="w-full min-w-0">
                            <p className="font-semibold text-gray-900 text-base uppercase tracking-[0.15em] truncate mb-0.5">
                              {userName}
                            </p>
                            <p className="text-xs text-primary-400 font-semibold tracking-wide truncate opacity-80">
                              {user?.email}
                            </p>
                          </div>
                        </button>

                        <div
                          className={cn(
                            'grid transition-all duration-300 ease-in-out',
                            isAuthExpanded
                              ? 'grid-rows-[1fr] opacity-100 mt-6'
                              : 'grid-rows-[0fr] opacity-0',
                          )}
                        >
                          <div className="overflow-hidden">
                            <div className="space-y-1 pt-4 border-t border-zinc-200/60">
                              <Link
                                href="/profile"
                                onClick={() => setIsOpen(false)}
                                className="flex items-center gap-4 py-3 text-xs text-gray-600 font-semibold hover:text-primary-500 transition-colors uppercase tracking-widest"
                              >
                                <UserCircle size={18} className="text-primary-400" /> My Profile
                              </Link>
                              <Link
                                href="/profile/address"
                                onClick={() => setIsOpen(false)}
                                className="flex items-center gap-4 py-3 text-xs text-gray-600 font-semibold hover:text-primary-500 transition-colors uppercase tracking-widest"
                              >
                                <MapPin size={18} className="text-primary-400" /> My Addresses
                              </Link>
                              <Link
                                href="/profile/orders"
                                onClick={() => setIsOpen(false)}
                                className="flex items-center gap-4 py-3 text-xs text-gray-600 font-semibold hover:text-primary-500 transition-colors uppercase tracking-widest"
                              >
                                <Package size={18} className="text-primary-400" /> My Orders
                              </Link>
                              <Link
                                href="/profile/wishlist"
                                onClick={() => setIsOpen(false)}
                                className="flex items-center gap-4 py-3 text-xs text-gray-600 font-semibold hover:text-primary-500 transition-colors uppercase tracking-widest"
                              >
                                <Star size={18} className="text-primary-400" /> My Wishlist
                              </Link>
                              <Link
                                href="/profile/notifications"
                                onClick={() => setIsOpen(false)}
                                className="flex items-center gap-4 py-3 text-xs text-gray-600 font-semibold hover:text-primary-500 transition-colors uppercase tracking-widest"
                              >
                                <Bell size={18} className="text-primary-400" /> Notifications
                              </Link>
                              <Link
                                href="/profile/settings"
                                onClick={() => setIsOpen(false)}
                                className="flex items-center gap-4 py-3 text-xs text-gray-600 font-semibold hover:text-primary-500 transition-colors uppercase tracking-widest"
                              >
                                <Settings size={18} className="text-primary-400" /> Settings
                              </Link>
                              <button
                                onClick={() => {
                                  logout();
                                  setIsOpen(false);
                                }}
                                className="flex items-center gap-4 py-3 text-xs text-primary-500 font-semibold hover:text-primary-600 transition-colors uppercase tracking-widest w-full text-left mt-4 pt-4 border-t border-gray-200/60"
                              >
                                <LogOut size={18} /> Logout
                              </button>
                            </div>
                          </div>
                        </div>
                      </div>
                    ) : (
                      <div className="relative overflow-hidden px-6 py-7 bg-linear-to-br from-primary-50/60 via-white to-white border-b border-primary-100/30">
                        {/* Soft glow */}
                        <div className="absolute -top-8 -right-8 w-28 h-28 bg-primary-200/20 rounded-full blur-2xl pointer-events-none" />
                        <div className="relative">
                          <p className="text-sm font-semibold text-primary-500 uppercase tracking-[0.25em] mb-1">
                            My Account
                          </p>
                          <p className="text-xs text-zinc-400 mb-5 font-medium">
                            Sign in for exclusive deals &amp; wishlist
                          </p>
                          <div className="flex flex-col gap-2.5">
                            <Link
                              href="/login"
                              onClick={() => setIsOpen(false)}
                              className="group relative overflow-hidden w-full bg-primary-500 text-white text-center py-3.5 text-xs font-bold uppercase tracking-[0.2em] hover:bg-primary-600 transition-all shadow-md shadow-primary-500/20"
                            >
                              <span className="relative z-10">Sign In</span>
                              <div className="absolute inset-0 w-1/3 h-full bg-white/15 -skew-x-12 -translate-x-full group-hover:translate-x-[400%] transition-transform duration-700" />
                            </Link>
                            <Link
                              href="/register"
                              onClick={() => setIsOpen(false)}
                              className="w-full bg-white border border-primary-200 text-primary-500 text-center py-3.5 text-xs font-bold uppercase tracking-[0.2em] hover:bg-primary-50 hover:border-primary-400 transition-all"
                            >
                              Create Account
                            </Link>
                          </div>
                        </div>
                      </div>
                    )}
                  </div>

                  <div className="px-6 mb-4 mt-2">
                    <p className="text-sm font-semibold text-primary-500 uppercase tracking-[0.2em]">
                      Explore Categories
                    </p>
                  </div>

                  <ul className="flex flex-col">
                    {/* Fixed links at top */}
                    <li>
                      <Link
                        href="/new-product"
                        onClick={() => setIsOpen(false)}
                        className={`flex items-center px-6 py-4  font-medium text-xs sm:text-sm tracking-wide border-b border-gray-50 ${pathname.includes('new-product') ? 'text-primary-400' : 'text-zinc-800'}`}
                      >
                        New in
                      </Link>
                    </li>

                    {/* Brands Dropdown */}
                    <li>
                      <div className="flex items-center justify-between border-b border-gray-50">
                        <Link
                          href="/brands"
                          onClick={() => setIsOpen(false)}
                          className={cn(
                            'flex-1 py-4 px-6 transition-colors font-medium text-xs sm:text-sm tracking-wide',
                            pathname === '/brands'
                              ? 'text-primary-500 bg-primary-50/10'
                              : 'text-zinc-800 hover:text-gray-900',
                          )}
                        >
                          Brands
                        </Link>
                        <button
                          onClick={(e) => toggleExpand('brands', e)}
                          aria-label={`${expandedCats['brands'] ? 'Collapse' : 'Expand'} Brands`}
                          aria-expanded={Boolean(expandedCats['brands'])}
                          className="p-4 text-gray-400 hover:text-gray-900 transition-colors"
                        >
                          <ChevronDown
                            size={18}
                            className={cn(
                              'transition-transform duration-200',
                              expandedCats['brands'] && 'rotate-180',
                            )}
                          />
                        </button>
                      </div>
                      {expandedCats['brands'] && (
                        <ul className="bg-zinc-50/50 animate-in slide-in-from-top-1 duration-200">
                          {brandsLoading ? (
                            <li className="px-10 py-3 text-xs text-gray-400 italic">
                              Loading brands...
                            </li>
                          ) : (
                            <>
                              {brands.map((brand) => (
                                <li key={brand.id}>
                                  <Link
                                    href={`/brand/${brand.slug}`}
                                    onClick={() => setIsOpen(false)}
                                    className="block py-3 pl-10 pr-6 text-xs sm:text-sm font-medium tracking-wide text-zinc-800 hover:text-primary-500 transition-colors min-w-0"
                                  >
                                    <span className="truncate">{brand.name}</span>
                                  </Link>
                                </li>
                              ))}
                              <li>
                                <Link
                                  href="/brands"
                                  onClick={() => setIsOpen(false)}
                                  className="block py-3 pl-10 pr-6 text-sm font-semibold text-primary-500 hover:text-primary-600 transition-colors border-t border-gray-100"
                                >
                                  View all brands →
                                </Link>
                              </li>
                            </>
                          )}
                        </ul>
                      )}
                    </li>

                    {/* Dynamic categories tree */}
                    {menuCategories
                      .filter((c) => c.is_active)
                      .map((cat) => renderCategoryLink(cat))}

                    {/* Fixed links at bottom */}

                    <li>
                      <Link
                        href="/sale"
                        onClick={() => setIsOpen(false)}
                        className="flex items-center px-6 py-4 text-zinc-800 font-medium text-xs sm:text-sm tracking-wide border-b border-gray-50"
                      >
                        Sale
                      </Link>
                    </li>
                  </ul>
                </nav>

                <div className="p-6 border-t border-gray-100 bg-zinc-50 mt-auto">
                  <p className="text-xs text-primary-400 text-center uppercase tracking-[0.4em] font-semibold">
                    Vinamnailsupply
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

function isVisibleCategory(category: Category | null): category is Category {
  return Boolean(
    category &&
    category.is_active &&
    !category.is_deleted &&
    category.name.toLowerCase() !== 'uncategorized' &&
    category.name.toLowerCase() !== 'see all categories',
  );
}

function getSelectedNavigationCategories(categories: Category[], selectedIds: string[]) {
  const selectedIdSet = new Set(selectedIds);
  const selectedCategories: Category[] = [];

  const visit = (nodes: Category[], hasSelectedAncestor = false) => {
    for (const node of nodes) {
      const isSelected = selectedIdSet.has(node.id);
      if (isSelected && !hasSelectedAncestor) {
        selectedCategories.push(node);
      }
      visit(node.children || [], hasSelectedAncestor || isSelected);
    }
  };

  visit(categories);

  return selectedIds
    .map((id) => selectedCategories.find((category) => category.id === id))
    .filter((category): category is Category => Boolean(category));
}
