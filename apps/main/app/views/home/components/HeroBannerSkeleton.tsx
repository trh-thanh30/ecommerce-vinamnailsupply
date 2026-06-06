import { Skeleton } from '@repo/ui/skeleton';

export default function HeroBannerSkeleton() {
  return (
    <div className="absolute inset-0 overflow-hidden bg-zinc-100">
      <Skeleton className="absolute inset-0 rounded-none bg-linear-to-r from-zinc-100 via-white to-zinc-100" />
      <div className="absolute inset-x-0 bottom-0 h-1/3 bg-linear-to-t from-zinc-200/70 to-transparent" />
    </div>
  );
}
