import { cn } from '@/lib/utils';
import { Skeleton } from '@repo/ui/skeleton';

type ProductListingPageSkeletonProps = {
  showSidebar?: boolean;
};

export default function ProductListingPageSkeleton({
  showSidebar = false,
}: ProductListingPageSkeletonProps) {
  return (
    <main
      aria-label="Loading product collection"
      aria-live="polite"
      className="min-h-screen bg-white pb-16"
    >
      <section className="relative mb-12 flex h-70 items-center justify-center overflow-hidden bg-[#fcfaf8] md:h-120">
        <Skeleton className="absolute inset-0 rounded-none bg-primary-100/60" />
        <div className="relative z-10 flex w-full max-w-xl flex-col items-center gap-4 px-6">
          <Skeleton className="h-7 w-44 rounded-full bg-white/80" />
          <Skeleton className="h-10 w-4/5 max-w-96 bg-white/90 md:h-14" />
        </div>
      </section>

      <section className="mx-auto w-full max-w-360 px-4 sm:px-6 lg:px-8">
        <div className="mb-10 flex items-center justify-center gap-3" aria-hidden="true">
          <Skeleton className="h-px flex-1 rounded-none" />
          <Skeleton className="h-6 w-40" />
          <Skeleton className="h-px flex-1 rounded-none" />
        </div>

        <div className="flex items-start gap-8">
          {showSidebar && (
            <aside className="hidden w-64 shrink-0 space-y-5 lg:block" aria-hidden="true">
              <Skeleton className="h-10 w-36" />
              {Array.from({ length: 7 }).map((_, index) => (
                <div key={index} className="flex items-center gap-3">
                  <Skeleton className="size-4" />
                  <Skeleton className={cn('h-4', index % 2 === 0 ? 'w-32' : 'w-44')} />
                </div>
              ))}
            </aside>
          )}

          <div className="min-w-0 flex-1">
            <div className="mb-8 flex items-center justify-between gap-4 border-y border-zinc-100 py-4">
              <Skeleton className="h-5 w-28" />
              <div className="flex gap-2">
                <Skeleton className="h-9 w-28 rounded-full" />
                <Skeleton className="h-9 w-24 rounded-full" />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3 md:grid-cols-3 md:gap-4 xl:grid-cols-5">
              {Array.from({ length: 10 }).map((_, index) => (
                <article key={index} className="border border-zinc-100 bg-white shadow-sm">
                  <Skeleton className="aspect-square w-full rounded-none" />
                  <div className="space-y-3 p-3 text-center">
                    <Skeleton className="mx-auto h-3 w-2/5" />
                    <Skeleton className="mx-auto h-4 w-4/5" />
                    <Skeleton className="mx-auto h-4 w-3/5" />
                    <Skeleton className="mx-auto mt-7 h-6 w-24" />
                    <Skeleton className="h-10 w-full rounded-none" />
                  </div>
                </article>
              ))}
            </div>
          </div>
        </div>
      </section>
    </main>
  );
}
