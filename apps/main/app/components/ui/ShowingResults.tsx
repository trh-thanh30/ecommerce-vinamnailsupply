import React from 'react';
import { formatCompactCount } from '@/app/utils/format-count';
import { cn } from '@/lib/utils';

interface ShowingResultsProps {
  currentPage: number;
  itemsPerPage: number;
  totalItems: number;
  className?: string;
  textClassName?: string;
}

export default function ShowingResults({
  currentPage,
  itemsPerPage,
  totalItems,
  className,
  textClassName = 'text-primary-400',
}: ShowingResultsProps) {
  const showingFrom = totalItems > 0 ? (currentPage - 1) * itemsPerPage + 1 : 0;
  const showingTo = Math.min(currentPage * itemsPerPage, totalItems);

  if (totalItems === 0) {
    return (
      <div className={cn('text-xs font-semibold uppercase tracking-[0.2em]', className)}>
        <span className="text-zinc-400">0 RESULTS</span>
      </div>
    );
  }

  return (
    <div
      className={cn(
        'flex items-center gap-1 text-xs font-semibold uppercase tracking-[0.2em]',
        className,
      )}
    >
      <span className="text-zinc-500 mr-2">SHOWING</span>
      <span className={textClassName}>
        {showingFrom}-{showingTo}
      </span>
      <span className="text-zinc-500 mx-2">OF</span>
      <span className={textClassName}>{formatCompactCount(totalItems)}</span>
      <span className="text-zinc-500 ml-1">RESULTS</span>
    </div>
  );
}
