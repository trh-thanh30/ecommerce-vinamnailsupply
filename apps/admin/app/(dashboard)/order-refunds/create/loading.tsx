import { Skeleton } from '@repo/ui/skeleton';

export default function CreateOrderRefundLoading() {
  return (
    <div className="mx-auto max-w-5xl space-y-6 pb-10">
      <Skeleton className="h-10 w-48" />
      <Skeleton className="h-40 w-full rounded-xl" />
      <Skeleton className="h-72 w-full rounded-xl" />
    </div>
  );
}
