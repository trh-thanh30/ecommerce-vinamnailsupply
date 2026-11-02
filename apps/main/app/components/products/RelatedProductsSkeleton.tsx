import { Skeleton } from '@repo/ui/skeleton';

const DESKTOP_CARD_COUNT = 5;
const MOBILE_CARD_COUNT = 2;

function RelatedProductCardSkeleton() {
  return (
    <div className="flex min-w-0 flex-col overflow-hidden rounded-md border border-zinc-100 bg-white shadow-sm shadow-zinc-100">
      <Skeleton className="aspect-square w-full rounded-none bg-zinc-100" />
      <div className="flex min-h-36 flex-col p-3 text-center">
        <Skeleton className="mx-auto h-3 w-2/5 bg-zinc-100" />
        <div className="mt-3 space-y-2">
          <Skeleton className="mx-auto h-4 w-4/5 bg-zinc-100" />
          <Skeleton className="mx-auto h-4 w-3/5 bg-zinc-100" />
        </div>
        <Skeleton className="mx-auto mt-auto h-5 w-20 bg-zinc-100" />
      </div>
    </div>
  );
}

export default function RelatedProductsSkeleton() {
  return (
    <section aria-label="Loading related products" aria-live="polite">
      <div className="md:mb-10 mb-6 flex items-center justify-between gap-4">
        <Skeleton className="h-5 w-48 bg-zinc-100 md:h-6 md:w-56" />
      </div>

      <div className="grid grid-cols-2 gap-3 md:hidden">
        {Array.from({ length: MOBILE_CARD_COUNT }).map((_, index) => (
          <RelatedProductCardSkeleton key={index} />
        ))}
      </div>

      <div className="hidden grid-cols-5 gap-3 md:grid">
        {Array.from({ length: DESKTOP_CARD_COUNT }).map((_, index) => (
          <RelatedProductCardSkeleton key={index} />
        ))}
      </div>
    </section>
  );
}
