import { cn } from '@/lib/utils';
import { Skeleton } from '@repo/ui/skeleton';

type AdminFormPageSkeletonProps = {
  compact?: boolean;
};

function FormCardSkeleton({ tall = false }: { tall?: boolean }) {
  return (
    <div className="rounded-xl border bg-background p-5 shadow-sm sm:p-6" aria-hidden="true">
      <Skeleton className="h-6 w-48" />
      <Skeleton className="mt-2 h-4 w-72 max-w-full" />
      <div className="mt-6 space-y-5">
        {Array.from({ length: tall ? 5 : 3 }).map((_, index) => (
          <div key={index} className="space-y-2">
            <Skeleton className="h-4 w-28" />
            <Skeleton className={cn('w-full', tall && index === 2 ? 'h-28' : 'h-10')} />
          </div>
        ))}
      </div>
    </div>
  );
}

export default function AdminFormPageSkeleton({ compact = false }: AdminFormPageSkeletonProps) {
  return (
    <div
      aria-label="Loading form details"
      aria-live="polite"
      className={cn('mx-auto space-y-4 pb-10 sm:space-y-6', compact ? 'max-w-4xl' : 'max-w-6xl')}
    >
      <header className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <div className="flex items-center gap-3">
          <Skeleton className="size-8 shrink-0" />
          <Skeleton className="h-8 w-52 sm:h-9 sm:w-64" />
        </div>
        <div className="flex gap-2">
          <Skeleton className="h-10 flex-1 sm:w-24 sm:flex-none" />
          <Skeleton className="h-10 flex-1 sm:w-32 sm:flex-none" />
        </div>
      </header>

      <div className={cn('grid min-w-0 gap-4 sm:gap-6', !compact && 'md:grid-cols-3')}>
        <div className={cn('space-y-4 sm:space-y-6', !compact && 'md:col-span-2')}>
          <FormCardSkeleton tall />
          <FormCardSkeleton />
        </div>
        {!compact && (
          <div className="space-y-4 sm:space-y-6">
            <FormCardSkeleton />
          </div>
        )}
      </div>
    </div>
  );
}
