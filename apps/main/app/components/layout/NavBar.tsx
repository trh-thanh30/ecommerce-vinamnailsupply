'use client';
import { useState, useEffect } from 'react';
import Link from 'next/link';
import { LucideIcon, ChevronDown } from 'lucide-react';
import { getCategoryUrl } from '../../../lib/utils';

interface NavBarProps {
  showIcons?: boolean;
  isScrolled?: boolean;
}

function NavLink({
  href,
  label,
  icon: Icon,
  showIcon = false,
}: {
  href: string;
  label: string;
  icon?: any;
  showIcon?: boolean;
}) {
  return (
    <Link
      href={href}
      className="flex items-center gap-2 font-small hover:text-pink-500 transition duration-200 text-sm md:text-base group whitespace-nowrap"
    >
      {label}{' '}
      {showIcon && Icon && (
        <Icon size={16} className="text-zinc-400 group-hover:text-pink-500 transition-colors" />
      )}
    </Link>
  );
}

export default function NavBar({ showIcons = false, isScrolled = false }: NavBarProps) {
  return (
    <nav
      className={`hidden md:block sticky z-40 transition-all duration-500 cubic-bezier(0.4, 0, 0.2, 1) ${
        isScrolled
          ? 'top-14 bg-white/90 backdrop-blur-md shadow-md border-t-0'
          : 'top-20 bg-zinc-900 border-t border-zinc-800'
      }`}
      aria-label="Main Navigation"
    >
      <div
        className={`max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 transition-all duration-500 cubic-bezier(0.4, 0, 0.2, 1) ${isScrolled ? 'py-1' : 'py-3'}`}
      >
        <ul
          className={`flex flex-wrap items-center justify-start gap-4 md:gap-x-6 md:gap-y-2 list-none p-0 m-0 ${isScrolled ? 'text-zinc-900' : 'text-zinc-100'}`}
        >
          <li>
            <NavLink href="/new-product" label="NEW IN" icon={ChevronDown} showIcon={showIcons} />
          </li>
          <li>
            <NavLink
              href={getCategoryUrl('Nail Polish')}
              label="NAIL POLISH"
              icon={ChevronDown}
              showIcon={showIcons}
            />
          </li>
          <li>
            <NavLink
              href={getCategoryUrl('Gel Polish')}
              label="GEL POLISH"
              icon={ChevronDown}
              showIcon={showIcons}
            />
          </li>
          <li>
            <NavLink
              href={getCategoryUrl('Nails')}
              label="NAILS"
              icon={ChevronDown}
              showIcon={showIcons}
            />
          </li>
          <li>
            <NavLink href="#" label="BRANDS" icon={ChevronDown} showIcon={showIcons} />
          </li>
          <li>
            <NavLink
              href={getCategoryUrl('Beauty')}
              label="BEAUTY"
              icon={ChevronDown}
              showIcon={showIcons}
            />
          </li>
          <li>
            <NavLink href="#" label="SALE" icon={ChevronDown} showIcon={showIcons} />
          </li>
        </ul>
      </div>
      {isScrolled && (
        <div className="absolute bottom-0 left-0 right-0 h-px bg-gray-100 shadow-sm" />
      )}
    </nav>
  );
}
