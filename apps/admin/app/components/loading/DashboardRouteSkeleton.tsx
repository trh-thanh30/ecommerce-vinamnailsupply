import { Skeleton } from '@repo/ui/skeleton';

export default function DashboardRouteSkeleton() {
  return (
    <div
      aria-label="Loading dashboard content"
      aria-live="polite"
      className="flex min-w-0 flex-col gap-4 sm:gap-6"
    >
      <header className="flex flex-col justify-between gap-4 border-b pb-4 sm:flex-row sm:items-end sm:pb-6">
        <div className="space-y-2">
          <Skeleton className="h-8 w-56 sm:h-9 sm:w-72" />
          <Skeleton className="h-4 w-full max-w-96" />
        </div>
        <Skeleton className="h-10 w-32" />
      </header>

      <section className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4" aria-hidden="true">
        {Array.from({ length: 4 }).map((_, index) => (
          <div key={index} className="rounded-xl border bg-background p-5 shadow-sm">
            <div className="flex items-center justify-between gap-4">
              <Skeleton className="h-4 w-24" />
              <Skeleton className="size-9 rounded-lg" />
            </div>
            <Skeleton className="mt-5 h-8 w-28" />
            <Skeleton className="mt-3 h-3 w-36" />
          </div>
        ))}
      </section>

      <section className="min-w-0 rounded-xl border bg-background shadow-sm" aria-hidden="true">
        <div className="flex flex-col justify-between gap-3 border-b p-4 sm:flex-row sm:items-center sm:p-5">
          <div className="space-y-2">
            <Skeleton className="h-5 w-40" />
            <Skeleton className="h-3 w-64 max-w-full" />
          </div>
          <div className="flex gap-2">
            <Skeleton className="h-9 w-24" />
            <Skeleton className="h-9 w-28" />
          </div>
        </div>

        <div className="space-y-0 p-4 sm:p-5">
          {Array.from({ length: 7 }).map((_, index) => (
            <div
              key={index}
              className="grid grid-cols-[minmax(0,2fr)_minmax(5rem,1fr)] items-center gap-4 border-b py-4 last:border-b-0 sm:grid-cols-[minmax(0,2fr)_repeat(3,minmax(5rem,1fr))]"
            >
              <div className="flex min-w-0 items-center gap-3">
                <Skeleton className="size-9 shrink-0 rounded-lg" />
                <div className="min-w-0 flex-1 space-y-2">
                  <Skeleton className="h-4 w-3/4" />
                  <Skeleton className="h-3 w-1/2" />
                </div>
              </div>
              <Skeleton className="h-4 w-full max-w-24" />
              <Skeleton className="hidden h-4 w-full max-w-20 sm:block" />
              <Skeleton className="hidden h-7 w-full max-w-20 rounded-full sm:block" />
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
