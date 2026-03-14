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
        'relative flex items-center gap-1.5 py-2 text-[12px] font-bold tracking-[0.1em] transition-all duration-300 group whitespace-nowrap uppercase',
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
          ? 'top-16 bg-[#fff9f3]/95 backdrop-blur-md border-b border-[#eaddcf] shadow-sm'
          : 'top-24 bg-[#fff9f3] border-b border-[#eaddcf]',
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
            <li key={link.label} className="flex items-center">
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
