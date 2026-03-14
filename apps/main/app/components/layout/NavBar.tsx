'use client';

import Link from 'next/link';
import { ChevronDown } from 'lucide-react';
import { getCategoryUrl } from '../../../lib/utils';
import { usePathname } from 'next/navigation';
import { cn } from '../../../lib/utils';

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
        'relative flex items-center gap-1.5 py-2 text-[13px] font-semibold tracking-wider transition-all duration-300 group whitespace-nowrap uppercase',
        isActive ? 'text-pink-600' : 'text-zinc-800 hover:text-pink-500',
      )}
    >
      {label}
      {showIcon && Icon && (
        <Icon
          size={14}
          className={cn(
            'transition-transform duration-300 group-hover:rotate-180',
            isActive ? 'text-pink-500' : 'text-zinc-400 group-hover:text-pink-500',
          )}
        />
      )}
      {/* Animated Underline */}
      <span
        className={cn(
          'absolute bottom-0 left-0 h-0.5 bg-pink-500 transition-all duration-300 ease-out',
          isActive ? 'w-full' : 'w-0 group-hover:w-full',
        )}
      />
    </Link>
  );
}

export default function NavBar({ showIcons = false, isScrolled = false }: NavBarProps) {
  const pathname = usePathname();

  const navLinks = [
    { label: 'NEW IN', href: '/new-product' },
    { label: 'NAIL POLISH', href: getCategoryUrl('Nail Polish') },
    { label: 'GEL POLISH', href: getCategoryUrl('Gel Polish') },
    { label: 'NAILS', href: getCategoryUrl('Nails') },
    { label: 'BRANDS', href: '#' },
    { label: 'BEAUTY', href: getCategoryUrl('Beauty') },
    { label: 'SALE', href: '#' },
  ];

  return (
    <nav
      className={cn(
        'hidden md:block sticky z-40 transition-all duration-500 ease-in-out',
        isScrolled
          ? 'top-14 bg-white/80 backdrop-blur-lg border-b border-zinc-200 shadow-sm'
          : 'top-20 bg-white border-y border-zinc-200',
      )}
      aria-label="Main Navigation"
    >
      <div
        className={cn(
          'max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 transition-all duration-500',
          isScrolled ? 'py-1.5' : 'py-3',
        )}
      >
        <ul className="flex items-center justify-start list-none p-0 m-0">
          {navLinks.map((link, index) => (
            <li key={link.label} className="flex items-center">
              {index !== 0 && (
                <span className="h-3 w-px bg-zinc-300 mx-4 md:mx-6" aria-hidden="true" />
              )}
              <NavLink
                href={link.href}
                label={link.label}
                icon={ChevronDown}
                showIcon={showIcons}
                isActive={pathname === link.href}
              />
            </li>
          ))}
        </ul>
      </div>
    </nav>
  );
}
