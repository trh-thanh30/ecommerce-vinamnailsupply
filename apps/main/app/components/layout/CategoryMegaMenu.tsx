'use client';

import React from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { ChevronRight } from 'lucide-react';
import { type Category } from '@repo/shared';

interface CategoryMegaMenuProps {
  parentCategory: Category | null;
  isOpen: boolean;
  onMouseEnter?: () => void;
  onClose: () => void;
}

export const CategoryMegaMenu = ({
  parentCategory,
  isOpen,
  onMouseEnter,
  onClose,
}: CategoryMegaMenuProps) => {
  const pathname = usePathname();
  if (!isOpen || !parentCategory || !parentCategory.children?.length) return null;

  const subCategories = parentCategory.children;

  const isPathActive = (slug: string) => pathname === `/product-category/${slug}`;

  const renderCategoryGroup = (cat: Category) => {
    const children = cat.children || [];
    const isActive = isPathActive(cat.slug) || children.some((c) => isPathActive(c.slug));

    return (
      <div key={cat.id} className="mb-8">
        <Link
          href={`/product-category/${cat.slug}`}
          className={`group flex items-center text-[15px] font-medium mb-3 uppercase tracking-wider transition-colors ${
            isActive ? 'text-primary-500' : 'text-zinc-900 hover:text-primary-500'
          }`}
          onClick={onClose}
        >
          {cat.name}
        </Link>
        <ul className="space-y-2">
          {children.slice(0, 8).map((child) => {
            const isItemActive = isPathActive(child.slug);
            return (
              <li key={child.id}>
                <Link
                  href={`/product-category/${child.slug}`}
                  className={`group flex items-center text-[13px] transition-colors ${
                    isItemActive
                      ? 'text-primary-500 font-medium'
                      : 'text-zinc-500 hover:text-primary-500'
                  }`}
                  onClick={onClose}
                >
                  <ChevronRight
                    size={12}
                    className={`mr-1.5 transition-colors ${
                      isItemActive
                        ? 'text-primary-500'
                        : 'text-gray-900/20 group-hover:text-primary-500'
                    }`}
                  />
                  <span>{child.name}</span>
                </Link>
              </li>
            );
          })}
          <li className="pt-1">
            <Link
              href={`/product-category/${cat.slug}`}
              className={`text-[12px] font-medium hover:underline transition-colors ${
                isPathActive(cat.slug) ? 'text-primary-500' : 'text-zinc-400 hover:text-zinc-900'
              }`}
              onClick={onClose}
            >
              View all {cat.name}
            </Link>
          </li>
        </ul>
      </div>
    );
  };

  return (
    <div
      className={`absolute top-full left-1/2 ${subCategories.length > 10 ? 'h-[80vh]' : 'h-fit'} overflow-y-auto -translate-x-1/2 w-full max-w-7xl bg-white border border-t-0 border-gray-100 shadow-2xl rounded-b-xl overflow-hidden z-50 animate-in fade-in slide-in-from-top-1 duration-200`}
      onMouseEnter={onMouseEnter}
      onMouseLeave={onClose}
    >
      <div className="mx-auto px-8 py-10 grid grid-cols-1 md:grid-cols-4 lg:grid-cols-5 gap-x-10 gap-y-2">
        {subCategories.map((subCat) => renderCategoryGroup(subCat))}
      </div>

      {/* Footer link for the parent category */}
      <div className="bg-zinc-50/50 border-t border-zinc-100 px-8 py-4 flex justify-between items-center">
        <p className="text-[13px] text-zinc-500 italic">
          Explore our complete {parentCategory.name} collection
        </p>
        <Link
          href={`/product-category/${parentCategory.slug}`}
          className="text-[13px] font-medium text-primary-500 hover:underline flex items-center gap-1"
          onClick={onClose}
        >
          View All {parentCategory.name}
          <ChevronRight size={14} />
        </Link>
      </div>
    </div>
  );
};
