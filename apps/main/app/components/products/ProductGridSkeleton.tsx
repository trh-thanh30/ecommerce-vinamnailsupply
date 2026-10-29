'use client';

import { cn, getGridClasses } from '@/lib/utils';
import { Skeleton } from '@repo/ui/skeleton';

type ProductGridSkeletonProps = {
  gridCols?: number;
  count?: number;
  className?: string;
  gridClassName?: string;
};

export default function ProductGridSkeleton({
  gridCols = 5,
  count = gridCols === 1 ? 4 : Math.max(gridCols * 2, 5),
  className,
  gridClassName,
}: ProductGridSkeletonProps) {
  if (gridCols === 1) {
    return (
      <div className={cn('w-full mb-12 md:mb-16', className)}>
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col gap-6">
            {Array.from({ length: count }).map((_, i) => (
              <div
                key={i}
                className="flex flex-col gap-4 rounded-2xl border border-zinc-100 bg-white p-4 md:flex-row md:items-start"
              >
                <Skeleton className="aspect-square w-full rounded-xl md:w-56 md:min-w-56" />
                <div className="flex flex-1 flex-col gap-4 py-1">
                  <div className="space-y-3">
                    <Skeleton className="h-4 w-24" />
                    <Skeleton className="h-7 w-full max-w-xl" />
                    <Skeleton className="h-4 w-full max-w-2xl" />
                    <Skeleton className="h-4 w-2/3" />
                  </div>
                  <div className="space-y-3 pt-2">
                    <Skeleton className="h-8 w-28" />
                    <Skeleton className="h-11 w-full max-w-xs rounded-full" />
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className={cn('w-full mb-12 md:mb-16', className)}>
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Desktop Skeleton Grid */}
        <div
          className={cn(
            'hidden transition-[grid-template-columns,gap] duration-300 ease-in-out md:grid [&>*]:transition-[width,transform] [&>*]:duration-300 [&>*]:ease-in-out',
            getGridClasses(gridCols),
            gridClassName,
          )}
        >
          {Array.from({ length: count }).map((_, i) => (
            <div key={i} className="flex h-full w-full flex-col border border-zinc-100 bg-white">
              <Skeleton className="aspect-square w-full rounded-none" />
              <div className="flex grow flex-col p-3 text-center">
                <Skeleton className="mx-auto mb-2 h-3 w-2/5" />
                <div className="space-y-2">
                  <Skeleton className="mx-auto h-4 w-4/5" />
                  <Skeleton className="mx-auto h-4 w-3/5" />
                </div>
                <div className="mt-auto pt-8">
                  <Skeleton className="mx-auto h-6 w-24" />
                  <Skeleton className="mt-3 h-10 w-full rounded-none" />
                </div>
              </div>
            </div>
          ))}
        </div>

        {/* Mobile Skeleton Grid */}
        <div className="md:hidden grid grid-cols-2 gap-3">
          {Array.from({ length: Math.min(count, 4) }).map((_, i) => (
            <div key={i} className="border border-zinc-100 bg-white shadow-sm">
              <Skeleton className="aspect-square w-full rounded-none" />
              <div className="p-2 text-center">
                <Skeleton className="mx-auto mb-2 h-3 w-2/5" />
                <div className="space-y-2">
                  <Skeleton className="mx-auto h-4 w-4/5" />
                  <Skeleton className="mx-auto h-4 w-3/5" />
                </div>
                <div className="pt-4 space-y-3">
                  <Skeleton className="mx-auto h-6 w-24" />
                  <Skeleton className="h-10 w-full rounded-none" />
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
