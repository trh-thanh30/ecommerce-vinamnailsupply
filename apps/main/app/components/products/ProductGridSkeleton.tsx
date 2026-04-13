'use client';

import { Skeleton } from '@repo/ui/skeleton';

export default function ProductGridSkeleton() {
  return (
    <div className="w-full mb-12 md:mb-16">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Desktop Skeleton Grid */}
        <div className="hidden md:grid md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-4">
          {Array.from({ length: 5 }).map((_, i) => (
            <div key={i} className="flex flex-col h-full w-full space-y-4">
              <Skeleton className="aspect-square w-full" />
              <div className="space-y-2 p-2">
                <Skeleton className="h-4 w-1/3 mx-auto" />
                <Skeleton className="h-6 w-full" />
                <div className="pt-4 space-y-2">
                  <Skeleton className="h-8 w-1/2 mx-auto" />
                  <Skeleton className="h-10 w-full" />
                </div>
              </div>
            </div>
          ))}
        </div>

        {/* Mobile Skeleton Slider */}
        <div className="md:hidden flex gap-3 overflow-hidden py-4 -mx-4 px-4">
          {Array.from({ length: 2 }).map((_, i) => (
            <div key={i} className="min-w-[75%] space-y-4">
              <Skeleton className="aspect-square w-full" />
              <div className="space-y-2 p-2">
                <Skeleton className="h-4 w-1/3 mx-auto" />
                <Skeleton className="h-6 w-full" />
                <div className="pt-4 space-y-2">
                  <Skeleton className="h-8 w-1/2 mx-auto" />
                  <Skeleton className="h-10 w-full" />
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
