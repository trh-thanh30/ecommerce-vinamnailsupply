import { formatCompactCount } from '@/app/utils/format-count';
import { cn } from '@/lib/utils';
import { Eye, ShoppingBag } from 'lucide-react';

export default function ProductCardMeta({
  viewCount,
  soldCount,
  compact = false,
}: {
  viewCount: number;
  soldCount: number;
  compact?: boolean;
}) {
  const hasMeta = viewCount > 0 || soldCount > 0;

  return (
    <div
      aria-hidden={!hasMeta}
      className={cn(
        'mb-2 flex h-4 items-center justify-center gap-2 text-zinc-400',
        !hasMeta && 'invisible',
        compact ? 'text-[10px]' : 'text-[11px]',
      )}
    >
      {viewCount > 0 && (
        <span className="inline-flex items-center gap-1 font-medium tabular-nums transition-colors duration-300 group-hover:text-primary-400">
          <Eye
            size={compact ? 10 : 11}
            className="text-zinc-300 transition-colors duration-300 group-hover:text-primary-400"
          />
          {formatCompactCount(viewCount)}
        </span>
      )}
      {soldCount > 0 && (
        <>
          {viewCount > 0 && (
            <span className="h-1 w-1 rounded-full bg-zinc-200 transition-colors duration-300 group-hover:bg-primary-400" />
          )}
          <span className="inline-flex items-center gap-1.5 font-medium tabular-nums transition-colors duration-300 group-hover:text-primary-400">
            <ShoppingBag
              size={compact ? 10 : 11}
              className="text-zinc-300 transition-colors duration-300 group-hover:text-primary-400"
            />
            {formatCompactCount(soldCount)} sold
          </span>
        </>
      )}
    </div>
  );
}
