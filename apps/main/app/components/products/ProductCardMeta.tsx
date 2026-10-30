import { formatCompactCount } from '@/app/utils/format-count';
import { cn } from '@/lib/utils';
import { Eye, ShoppingBag } from 'lucide-react';

export default function ProductCardMeta({
  viewCount,
  soldCount,
  compact = false,
  showViews = true,
  showSold = true,
}: {
  viewCount: number;
  soldCount: number;
  compact?: boolean;
  showViews?: boolean;
  showSold?: boolean;
}) {
  if (!showViews && !showSold) return null;
  const hasViews = showViews && viewCount > 0;
  const hasSold = showSold && soldCount > 0;
  const hasMeta = hasViews || hasSold;

  return (
    <div
      aria-hidden={!hasMeta}
      className={cn(
        'mb-2 flex h-4 items-center justify-center gap-2 text-zinc-400',
        !hasMeta && 'invisible',
        compact ? 'text-[10px]' : 'text-[11px]',
      )}
    >
      {hasViews && (
        <span className="inline-flex items-center gap-1 font-medium tabular-nums transition-colors duration-300 group-hover:text-primary-400">
          <Eye
            size={compact ? 10 : 11}
            className="text-zinc-300 transition-colors duration-300 group-hover:text-primary-400"
          />
          {formatCompactCount(viewCount)}
        </span>
      )}
      {hasSold && (
        <>
          {hasViews && (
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
