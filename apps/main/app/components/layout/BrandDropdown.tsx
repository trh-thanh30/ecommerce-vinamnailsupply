'use client';

import React from 'react';
import Link from 'next/link';
import { usePathname, useSearchParams } from 'next/navigation';
import { ChevronRight } from 'lucide-react';
import { useBrands } from '@/app/hooks/useBrand';
import { Skeleton } from '@repo/ui/skeleton';

interface BrandDropdownProps {
  isOpen: boolean;
  onMouseEnter: () => void;
  onClose: () => void;
}

export const BrandDropdown = ({ isOpen, onMouseEnter, onClose }: BrandDropdownProps) => {
  const { data: brandsRes, isLoading } = useBrands({ limit: 100, sort_by: 'name', sort: 'asc' });
  const brands = brandsRes?.data || [];
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const currentQuery = searchParams.get('q');

  if (!isOpen) return null;

  return (
    <div
      className="absolute top-full left-1/2 -translate-x-1/2 w-full max-w-6xl bg-white border border-t-0 border-gray-100 shadow-2xl rounded-b-xl overflow-hidden z-50 animate-in fade-in slide-in-from-top-1 duration-200"
      onMouseEnter={onMouseEnter}
      onMouseLeave={onClose}
    >
      <div className="mx-auto px-8 py-8">
        <div className="flex items-center justify-between mb-6 border-b border-zinc-100 pb-4">
          <h2 className="text-[18px] font-bold text-zinc-900 uppercase tracking-tight">
            Our Brands
          </h2>
          <Link
            href="/brands"
            className={`text-[13px] font-semibold flex items-center transition-colors ${
              pathname === '/brands'
                ? 'text-primary-500 underline'
                : 'text-gray-900 hover:underline'
            }`}
            onClick={onClose}
          >
            See all brands <ChevronRight size={14} className="ml-1" />
          </Link>
        </div>

        {isLoading ? (
          <div className="grid grid-cols-4 gap-4">
            {[1, 2, 3, 4, 5, 6, 7, 8].map((i) => (
              <Skeleton key={i} className="h-6 w-full rounded bg-zinc-100" />
            ))}
          </div>
        ) : (
          <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-6 gap-x-8 gap-y-3">
            {brands.map((brand) => {
              const isBrandActive = pathname === '/search' && currentQuery === brand.name;
              return (
                <Link
                  key={brand.id}
                  href={`/search?q=${encodeURIComponent(brand.name)}`}
                  className={`text-[13px] transition-colors flex items-center group py-0.5 ${
                    isBrandActive
                      ? 'text-primary-500 font-medium'
                      : 'text-zinc-600 hover:text-primary-500'
                  }`}
                  onClick={onClose}
                >
                  <div
                    className={`w-1.5 h-1.5 rounded-full mr-2 transition-all ${
                      isBrandActive
                        ? 'bg-primary-500'
                        : 'bg-primary-500/0 group-hover:bg-primary-500/40'
                    }`}
                  />
                  <span>{brand.name}</span>
                </Link>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
};
