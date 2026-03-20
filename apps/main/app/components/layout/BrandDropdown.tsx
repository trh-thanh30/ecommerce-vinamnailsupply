'use client';

import React from 'react';
import Link from 'next/link';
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

  if (!isOpen) return null;

  return (
    <div
      className="absolute top-full left-0 w-full bg-white border-b shadow-xl z-50 animate-in fade-in slide-in-from-top-1 duration-200"
      onMouseEnter={onMouseEnter}
      onMouseLeave={onClose}
    >
      <div className="max-w-7xl mx-auto px-4 py-8">
        <div className="flex items-center justify-between mb-6 border-b border-zinc-100 pb-4">
          <h2 className="text-[18px] font-bold text-zinc-900 uppercase tracking-tight">
            Our Brands
          </h2>
          <Link
            href="/brands"
            className="text-[13px] font-semibold text-emerald hover:underline flex items-center"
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
            {brands.map((brand) => (
              <Link
                key={brand.id}
                href={`/search?q=${encodeURIComponent(brand.name)}`}
                className="text-[13px] text-zinc-600 hover:text-emerald transition-colors flex items-center group py-0.5"
                onClick={onClose}
              >
                <div className="w-1.5 h-1.5 rounded-full bg-emerald/0 group-hover:bg-emerald/40 mr-2 transition-all" />
                <span>{brand.name}</span>
              </Link>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
