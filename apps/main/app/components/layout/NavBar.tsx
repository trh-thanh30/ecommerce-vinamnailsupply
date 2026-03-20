'use client';

import Link from 'next/link';
import { ChevronDown } from 'lucide-react';
import { usePathname } from 'next/navigation';
import { cn } from '@/lib/utils';

interface NavBarProps {
  showIcons?: boolean;
  isScrolled?: boolean;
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
        'relative flex items-center gap-1.5 py-2 text-[14px] font-bold tracking-widest transition-all duration-300 group whitespace-nowrap uppercase',
        isActive ? 'text-emerald' : 'text-emerald/70 hover:text-emerald',
      )}
    >
      {label}
      {showIcon && Icon && (
        <Icon
          size={14}
          className={cn(
            'transition-transform duration-300 group-hover:rotate-180',
            isActive ? 'text-emerald' : 'text-emerald/40 group-hover:text-emerald',
          )}
        />
      )}
      <span
        className={cn(
          'absolute bottom-0 left-1/2 -translate-x-1/2 h-0.5 bg-emerald transition-all duration-300 ease-out',
          isActive ? 'w-full' : 'w-0 group-hover:w-full',
        )}
      />
    </Link>
  );
}

import { useCategoryTree } from '@/app/hooks/useCategory';
import { Skeleton } from '@repo/ui/skeleton';
import { useState, useRef } from 'react';
import { CategoryMegaMenu } from './CategoryMegaMenu';
import { BrandDropdown } from './BrandDropdown';

export default function NavBar({ showIcons = false, isScrolled = false }: NavBarProps) {
  const pathname = usePathname();
  const { data: categories, isLoading } = useCategoryTree();
  const [activeMegaMenu, setActiveMegaMenu] = useState<string | null>(null);
  const timeoutRef = useRef<NodeJS.Timeout | null>(null);

  const handleMouseEnter = (label: string) => {
    if (timeoutRef.current) clearTimeout(timeoutRef.current);
    setActiveMegaMenu(label);
  };

  const handleMouseLeave = () => {
    timeoutRef.current = setTimeout(() => {
      setActiveMegaMenu(null);
    }, 150);
  };

  const navLinks = [
    { label: 'NEW IN', href: '/new-product' },
    { label: 'NAIL POLISH', href: '/product-category/nail-polish', hasMega: true },
    // { label: 'GEL POLISH', href: '/product-category/gel-polish', hasMega: true },
    // { label: 'NAILS', href: '#', hasMega: true },
    { label: 'BRANDS', href: '/#', hasMega: true },
    { label: 'BEAUTY', href: '/product-category/beauty' },
    { label: 'SALE', href: '/sale' },
  ];

  if (isLoading) {
    return (
      <nav
        className={cn(
          'hidden md:block sticky z-40 transition-all duration-500 ease-in-out',
          isScrolled
            ? 'top-16 bg-white/95 backdrop-blur-md border-b shadow-sm'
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
        'hidden md:block sticky z-40 transition-all duration-500 ease-in-out',
        isScrolled
          ? 'top-16 bg-white/95 backdrop-blur-md border-b shadow-sm'
          : 'top-24 bg-white border-b ',
      )}
      aria-label="Main Navigation"
    >
      <div
        className={cn(
          'max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 transition-all duration-500',
          isScrolled ? 'py-1' : 'py-2.5',
        )}
      >
        <ul className="flex items-center justify-center list-none p-0 m-0 space-x-8 lg:space-x-12">
          {navLinks.map((link) => (
            <li
              key={link.label}
              className="flex items-center"
              onMouseEnter={() => link.hasMega && handleMouseEnter(link.label)}
              onMouseLeave={handleMouseLeave}
            >
              <NavLink
                href={link.href}
                label={link.label}
                icon={ChevronDown}
                showIcon={link.hasMega || showIcons}
                isActive={pathname === link.href || (link.hasMega && activeMegaMenu === link.label)}
              />
            </li>
          ))}
        </ul>
      </div>

      <CategoryMegaMenu
        categories={categories || []}
        isOpen={
          activeMegaMenu === 'NAILS' ||
          activeMegaMenu === 'GEL POLISH' ||
          activeMegaMenu === 'NAIL POLISH'
        }
        onMouseEnter={() => {
          if (timeoutRef.current) clearTimeout(timeoutRef.current);
        }}
        onClose={() => setActiveMegaMenu(null)}
      />

      <BrandDropdown
        isOpen={activeMegaMenu === 'BRANDS'}
        onMouseEnter={() => {
          if (timeoutRef.current) clearTimeout(timeoutRef.current);
        }}
        onClose={() => setActiveMegaMenu(null)}
      />
    </nav>
  );
}
