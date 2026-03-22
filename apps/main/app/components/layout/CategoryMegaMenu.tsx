'use client';

import React from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { ChevronRight } from 'lucide-react';
import { type Category } from '@repo/shared';

interface CategoryMegaMenuProps {
  categories: Category[];
  isOpen: boolean;
  onMouseEnter?: () => void;
  onClose: () => void;
}

export const CategoryMegaMenu = ({
  categories,
  isOpen,
  onMouseEnter,
  onClose,
}: CategoryMegaMenuProps) => {
  const pathname = usePathname();
  if (!isOpen) return null;

  const isPathActive = (slug: string) => pathname === `/product-category/${slug}`;

  const isCategoryActive = (cat?: Category, items?: Category[]) => {
    if (items) return items.some((item) => isPathActive(item.slug));
    if (!cat) return false;
    if (isPathActive(cat.slug)) return true;
    return cat.children?.some((child) => isPathActive(child.slug));
  };

  // Helper to find a category by slug or name
  const findCat = (key: string) => categories.find((c) => c.slug === key || c.name === key);

  // Group 1: Nail Polish & Gel Polish
  const nailPolish = findCat('nail-polish');
  const gelPolish = findCat('gel-polish');

  // Group 2: Acrylic & Gel Builder
  const acrylicSystem = findCat('acrylic-nail-powders-system');
  const gelSculpting = findCat('gel-sculpting-system');

  // Group 3: Manicure & Tools
  const manicurePedicure = findCat('manicure-pedicure');
  const nailTools = findCat('nail-tools');

  // Group 4: Electrical & Salon & Misc
  const electricals = findCat('electricals-equipment');
  const salonEssentials = findCat('essentials-nails');

  // Misc items (these might be root categories or children of others)
  const miscItems = [
    findCat('nail-art'),
    findCat('salon-furniture-nails'),
    findCat('hygiene-safety'),
    findCat('gift-sets'),
  ].filter(Boolean) as Category[];

  const renderCategoryGroup = (title: string, cat?: Category, items?: Category[]) => {
    const children = items || cat?.children || [];
    if (!cat && (!items || items.length === 0)) return null;

    const isActive = isCategoryActive(cat, items);

    return (
      <div className="mb-8">
        <h3
          className={`text-[15px] font-semibold mb-4 uppercase tracking-wider transition-colors ${
            isActive ? 'text-primary-500' : 'text-zinc-900'
          }`}
        >
          {cat ? cat.name : title}
        </h3>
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
                      : 'text-zinc-600 hover:text-primary-500'
                  }`}
                  onClick={onClose}
                >
                  <ChevronRight
                    size={12}
                    className={`mr-2 transition-colors ${
                      isItemActive
                        ? 'text-primary-500'
                        : 'text-gray-900/40 group-hover:text-primary-500'
                    }`}
                  />
                  <span>{child.name}</span>
                </Link>
              </li>
            );
          })}
          {cat && (
            <li className="pt-1">
              <Link
                href={`/product-category/${cat.slug}`}
                className={`text-[12px] font-semibold hover:underline transition-colors ${
                  isPathActive(cat.slug) ? 'text-primary-500' : 'text-gray-900'
                }`}
                onClick={onClose}
              >
                View all {cat.name}
              </Link>
            </li>
          )}
        </ul>
      </div>
    );
  };

  const renderDescriptionSection = (title: string, cat?: Category) => {
    if (!cat) return null;
    const isActive = isCategoryActive(cat);

    return (
      <div className="mb-10">
        <h3
          className={`text-[16px] font-bold mb-2 uppercase tracking-wider transition-colors ${
            isActive ? 'text-primary-500' : 'text-zinc-900'
          }`}
        >
          {title}
        </h3>
        <ul className="space-y-2">
          <li>
            <Link
              href={`/product-category/${cat.slug}`}
              className={`group flex items-center text-[13px] transition-colors ${
                isPathActive(cat.slug)
                  ? 'text-primary-500 font-medium'
                  : 'text-zinc-600 hover:text-gray-900'
              }`}
              onClick={onClose}
            >
              <ChevronRight
                size={12}
                className={`mr-2 transition-colors ${
                  isPathActive(cat.slug)
                    ? 'text-primary-500'
                    : 'text-gray-900/40 group-hover:text-gray-900'
                }`}
              />
              <span
                className={
                  isPathActive(cat.slug) ? 'text-primary-500' : 'font-medium text-zinc-800'
                }
              >
                View all {title}
              </span>
            </Link>
          </li>
          {cat.children?.slice(0, 2).map((child) => {
            const isItemActive = isPathActive(child.slug);
            return (
              <li key={child.id}>
                <Link
                  href={`/product-category/${child.slug}`}
                  className={`group flex items-center text-[13px] transition-colors ${
                    isItemActive
                      ? 'text-primary-500 font-medium'
                      : 'text-zinc-600 hover:text-gray-900'
                  }`}
                  onClick={onClose}
                >
                  <ChevronRight
                    size={12}
                    className={`mr-2 transition-colors ${
                      isItemActive
                        ? 'text-primary-500'
                        : 'text-gray-900/40 group-hover:text-gray-900'
                    }`}
                  />
                  <span>{child.name}</span>
                </Link>
              </li>
            );
          })}
        </ul>
      </div>
    );
  };

  return (
    <div
      className="absolute top-full left-1/2 -translate-x-1/2 w-full max-w-6xl bg-white border border-t-0 border-gray-100 shadow-2xl rounded-b-xl overflow-hidden z-50 animate-in fade-in slide-in-from-top-1 duration-200"
      onMouseEnter={onMouseEnter}
      onMouseLeave={onClose}
    >
      <div className="mx-auto px-8 py-10 grid grid-cols-4 gap-10">
        {/* Column 1: Feature Sections */}
        <div className="bg-zinc-50/50 p-6 -m-10 mr-0 border-r border-zinc-100 rounded-bl-xl">
          {renderDescriptionSection('Nail Polishes', nailPolish)}
          {renderDescriptionSection('Gel Polishes', gelPolish)}
        </div>

        {/* Column 2 */}
        <div>
          {renderCategoryGroup('Acrylic Nails System', acrylicSystem)}
          {renderCategoryGroup('Gel Sculpting & Builder Systems', gelSculpting)}
        </div>

        {/* Column 3 */}
        <div>
          {renderCategoryGroup('Manicure & pedicure', manicurePedicure)}
          {renderCategoryGroup('Nail Tools & Accessories', nailTools)}
        </div>

        {/* Column 4 */}
        <div>
          {renderCategoryGroup('Electricals', electricals)}
          {renderCategoryGroup('Salon Essentials', salonEssentials)}
          {renderCategoryGroup('Misc', undefined, miscItems)}
        </div>
      </div>
    </div>
  );
};
