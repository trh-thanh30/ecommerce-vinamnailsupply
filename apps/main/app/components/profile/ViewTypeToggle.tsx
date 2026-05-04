'use client';

import { cn } from '@/lib/utils';
import { LayoutGrid, Table as TableIcon } from 'lucide-react';

export type ProfileViewType = 'card' | 'table';

interface ViewTypeToggleProps {
  viewType: ProfileViewType;
  onViewTypeChange: (viewType: ProfileViewType) => void;
  className?: string;
}

export function ViewTypeToggle({ viewType, onViewTypeChange, className }: ViewTypeToggleProps) {
  return (
    <div className={cn('hidden items-center gap-1 rounded-md bg-zinc-100 p-1 sm:flex', className)}>
      <button
        type="button"
        onClick={() => onViewTypeChange('card')}
        className={cn(
          'rounded-sm p-2 transition-all',
          viewType === 'card'
            ? 'bg-white text-primary-400 shadow-sm'
            : 'text-zinc-400 hover:cursor-pointer hover:text-primary-500',
        )}
        aria-label="View as cards"
      >
        <LayoutGrid size={18} />
      </button>
      <button
        type="button"
        onClick={() => onViewTypeChange('table')}
        className={cn(
          'rounded-sm p-2 transition-all',
          viewType === 'table'
            ? 'bg-white text-primary-400 shadow-sm'
            : 'text-zinc-400 hover:cursor-pointer hover:text-primary-500',
        )}
        aria-label="View as table"
      >
        <TableIcon size={18} />
      </button>
    </div>
  );
}
