'use client';

import { cn } from '@/lib/utils';
import { type Category, type StorefrontSetting } from '@repo/shared';
import { ChevronDown } from 'lucide-react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';

interface NavBarProps {
  isScrolled?: boolean;
  initialStorefrontSetting?: StorefrontSetting;
}

function NavLink({
  href,
  label,
  icon: Icon,
  showIcon = false,
  isActive = false,
}: {
  href: string;
  label: string;
  icon?: React.ElementType;
  showIcon?: boolean;
  isActive?: boolean;
}) {
  return (
    <Link
      href={href}
      className={cn(
        'relative flex items-center gap-1.5 py-2 text-sm font-medium tracking-widest transition-all duration-300 group whitespace-nowrap uppercase',
        isActive ? 'text-primary-400' : 'text-gray-900/70 hover:text-primary-400',
      )}
    >
      {label}
      {showIcon && Icon && (
        <Icon
          size={14}
          className={cn(
            'transition-transform duration-300 group-hover:rotate-180',
            isActive ? 'text-primary-400' : 'text-gray-900/40 group-hover:text-primary-400',
          )}
        />
      )}
      <span
        className={cn(
          'absolute bottom-0 left-1/2 -translate-x-1/2 h-0.5 bg-primary-500 transition-all duration-300 ease-out',
          isActive ? 'w-full' : 'w-0 group-hover:w-full',
        )}
      />
    </Link>
  );
}

import { useCategoryTree } from '@/app/hooks/useCategory';
import { useStorefrontSetting } from '@/app/hooks/useStorefrontSetting';
import { isVisibleCategory } from '@/app/utils/category-display';
import { Skeleton } from '@repo/ui/skeleton';
import { useRef, useState } from 'react';
import { BrandDropdown } from './BrandDropdown';
import { CategoryMegaMenu } from './CategoryMegaMenu';

export default function NavBar({ isScrolled = false, initialStorefrontSetting }: NavBarProps) {
  const pathname = usePathname();
  const { data: categories, isLoading } = useCategoryTree();
  const { data: storefrontSetting } = useStorefrontSetting(initialStorefrontSetting);
  const [activeMegaCategory, setActiveMegaCategory] = useState<Category | null>(null);
  const [activeMenuLabel, setActiveMenuLabel] = useState<string | null>(null);
  const timeoutRef = useRef<NodeJS.Timeout | null>(null);

  interface NavLinkItem {
    label: string;
    href: string;
    hasMega?: boolean;
    category?: Category;
  }

  const handleMouseEnter = (link: { label: string; category?: Category; hasMega?: boolean }) => {
    if (timeoutRef.current) clearTimeout(timeoutRef.current);
    setActiveMenuLabel(link.label);
    if (link.category && link.hasMega) {
      setActiveMegaCategory(link.category);
    } else {
      setActiveMegaCategory(null);
    }
  };

  const handleMouseLeave = () => {
    timeoutRef.current = setTimeout(() => {
      setActiveMenuLabel(null);
      setActiveMegaCategory(null);
    }, 150);
  };

  // Static leading links
  const leadingLinks: NavLinkItem[] = [{ label: 'NEW IN', href: '/new-product' }];

  // Dynamic category links (excluding specific ones if needed, e.g., 'Uncategorized')
  const selectedCategoryIds = storefrontSetting?.header_category_ids ?? [];
  const hasCustomHeaderCategories = selectedCategoryIds.length > 0;
  const navigationCategories = hasCustomHeaderCategories
    ? getSelectedNavigationCategories(categories || [], selectedCategoryIds)
    : categories || [];

  const dynamicCategoryLinks: NavLinkItem[] = navigationCategories
    .filter(isVisibleCategory)
    .map((cat) => ({
      label: cat.name,
      href: `/product-category/${cat.slug}`,
      hasMega: (cat.children?.length || 0) > 0,
      category: cat,
    }));

  // Static tail links
  const trailingLinks: NavLinkItem[] = [
    { label: 'BRANDS', href: '/brands', hasMega: true },
    { label: 'SALE', href: '/sale' },
  ];

  // Combine all links, but limit dynamic ones to prevent overflow
  // High traffic/important ones usually come first
  const allLinks: NavLinkItem[] = [
    ...leadingLinks,
    ...(hasCustomHeaderCategories ? dynamicCategoryLinks : dynamicCategoryLinks.slice(0, 7)),
    ...trailingLinks,
  ];

  if (isLoading) {
    return (
      <nav
        className={cn(
          'hidden md:block sticky z-40 transition-all duration-500 ease-in-out',
          isScrolled
            ? 'top-16 bg-white/95 backdrop-blur-md shadow-sm shadow-primary-50'
            : 'top-24 bg-white border-b ',
        )}
      >
        <div
          className={cn(
            'max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex items-center justify-center space-x-8 lg:space-x-12',
            isScrolled ? 'py-2' : 'py-3.5',
          )}
        >
          {[1, 2, 3, 4, 5, 6, 7].map((i) => (
            <Skeleton key={i} className="h-4 w-24 rounded-full bg-zinc-100" />
          ))}
        </div>
      </nav>
    );
  }

  return (
    <nav
      className={cn(
        'hidden xl:block relative z-40 transition-all duration-500 ease-in-out',
        isScrolled
          ? 'bg-white/95 backdrop-blur-md shadow-sm shadow-primary-50'
          : 'bg-white border-b ',
      )}
      aria-label="Main Navigation"
    >
      <div
        className={cn(
          'mx-auto w-full max-w-7xl overflow-hidden px-4 sm:px-6 lg:px-8 transition-all duration-500',
          isScrolled ? 'py-1' : 'py-2.5',
        )}
      >
        <ul className="custom-scrollbar navbar-scrollbar mx-auto flex w-fit max-w-full list-none items-center gap-6 overflow-x-auto overflow-y-hidden p-0 lg:gap-10">
          {allLinks.map((link) => (
            <li
              key={link.label}
              className="flex shrink-0 items-center"
              onMouseEnter={() => handleMouseEnter(link)}
              onMouseLeave={handleMouseLeave}
            >
              <NavLink
                href={link.href}
                label={link.label}
                icon={ChevronDown}
                showIcon={!!link.hasMega}
                isActive={
                  pathname === link.href || (link.hasMega && activeMenuLabel === link.label)
                }
              />
            </li>
          ))}
        </ul>
      </div>

      <CategoryMegaMenu
        parentCategory={activeMegaCategory}
        isOpen={!!activeMegaCategory}
        onMouseEnter={() => {
          if (timeoutRef.current) clearTimeout(timeoutRef.current);
        }}
        onClose={() => {
          setActiveMenuLabel(null);
          setActiveMegaCategory(null);
        }}
      />

      <BrandDropdown
        isOpen={activeMenuLabel === 'BRANDS'}
        onMouseEnter={() => {
          if (timeoutRef.current) clearTimeout(timeoutRef.current);
        }}
        onClose={() => setActiveMenuLabel(null)}
      />
    </nav>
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
