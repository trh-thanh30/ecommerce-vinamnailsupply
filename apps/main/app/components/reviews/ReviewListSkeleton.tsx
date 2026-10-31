import { Skeleton } from '@repo/ui/skeleton';

export default function ReviewListSkeleton() {
  return (
    <section
      aria-label="Loading customer reviews"
      aria-live="polite"
      className="mt-8 border-t border-zinc-100 py-16"
    >
      <Skeleton className="mb-8 h-5 w-48 bg-zinc-100 md:h-6 md:w-56" />

      <div className="grid border-y border-zinc-100 md:grid-cols-3">
        {Array.from({ length: 3 }).map((_, columnIndex) => (
          <div
            key={columnIndex}
            className="flex min-h-36 flex-col justify-center gap-3 py-8 md:border-r md:px-6 md:last:border-r-0"
          >
            <Skeleton className="h-5 w-36 bg-zinc-100" />
            <Skeleton className="h-3 w-48 max-w-full bg-zinc-100" />
            <Skeleton className="h-3 w-32 bg-zinc-100" />
          </div>
        ))}
      </div>

      <div className="mt-10 space-y-5">
        {Array.from({ length: 2 }).map((_, index) => (
          <div key={index} className="border-b border-zinc-100 pb-5">
            <div className="flex items-center gap-3">
              <Skeleton className="h-10 w-10 rounded-full bg-zinc-100" />
              <div className="space-y-2">
                <Skeleton className="h-4 w-32 bg-zinc-100" />
                <Skeleton className="h-3 w-24 bg-zinc-100" />
              </div>
            </div>
            <div className="mt-4 space-y-2">
              <Skeleton className="h-3 w-full bg-zinc-100" />
              <Skeleton className="h-3 w-4/5 bg-zinc-100" />
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}
