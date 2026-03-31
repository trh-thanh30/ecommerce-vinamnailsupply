'use client';

import React from 'react';
import { Skeleton } from '@repo/ui/skeleton';

export default function CartSkeleton() {
  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 animate-pulse">
      {/* Checkout Steps Skeleton */}
      <div className="mb-12 flex justify-center gap-4">
        {[1, 2, 3].map((i) => (
          <div key={i} className="flex flex-col items-center gap-2">
            <Skeleton className="h-8 w-8 rounded-full" />
            <Skeleton className="h-3 w-16" />
          </div>
        ))}
      </div>

      <div className="flex flex-col lg:flex-row gap-6 lg:gap-8">
        {/* Product List Section Skeleton */}
        <div className="lg:w-2/3 space-y-4">
          <div className="h-10 border-b border-zinc-100 flex items-center justify-between px-4 mb-4">
            <Skeleton className="h-5 w-32" />
            <Skeleton className="h-5 w-64 hidden lg:block" />
          </div>
          {[1, 2, 3].map((i) => (
            <div key={i} className="border border-zinc-50 p-4 rounded-md flex gap-4 items-center">
              <Skeleton className="h-24 w-24 rounded-sm" />
              <div className="flex-1 space-y-2">
                <Skeleton className="h-5 w-3/4" />
                <Skeleton className="h-3 w-1/4" />
              </div>
              <Skeleton className="h-8 w-24 hidden lg:block" />
            </div>
          ))}
        </div>

        {/* Sidebar Section Skeleton */}
        <div className="lg:w-1/3">
          <div className="border border-zinc-50 p-6 rounded-md space-y-6">
            <Skeleton className="h-8 w-1/2" />
            <div className="space-y-4">
              <div className="flex justify-between">
                <Skeleton className="h-4 w-20" />
                <Skeleton className="h-4 w-16" />
              </div>
              <div className="flex justify-between">
                <Skeleton className="h-4 w-20" />
                <Skeleton className="h-4 w-16" />
              </div>
            </div>
            <Skeleton className="h-12 w-full mt-6" />
          </div>
        </div>
      </div>
    </div>
  );
}
