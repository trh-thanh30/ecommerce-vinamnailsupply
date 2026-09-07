'use client';

import { Loader2 } from 'lucide-react';

type LoadMoreSectionProps = {
  showing: number;
  total: number;
  itemLabel: string;
  isLoading?: boolean;
  idleLabel?: string;
  onClick: () => void;
};

export default function LoadMoreSection({
  showing,
  total,
  itemLabel,
  isLoading = false,
  idleLabel = 'Load More',
  onClick,
}: LoadMoreSectionProps) {
  return (
    <div className="flex justify-center flex-col items-center gap-4 mt-12">
      <p className="text-sm font-medium text-primary-400 text-center">
        Showing {showing} of {total} {itemLabel}
      </p>
      <button
        type="button"
        onClick={onClick}
        disabled={isLoading}
        className="group relative flex items-center justify-center gap-3 bg-white border cursor-pointer border-primary-400 text-primary-400 px-12 py-4 rounded-full text-sm font-medium uppercase tracking-[0.2em] transition-all hover:bg-primary-400 hover:text-white active:scale-95 disabled:opacity-50 disabled:cursor-not-allowed shadow-xl shadow-primary-400/5 hover:shadow-primary-400/20 duration-200"
      >
        {isLoading ? (
          <>
            <Loader2 size={18} className="animate-spin" />
            <span>Loading...</span>
          </>
        ) : (
          <>
            <span>{idleLabel}</span>
            <div className="w-1.5 h-1.5 rounded-full bg-primary-400 group-hover:bg-white transition-colors" />
          </>
        )}
      </button>
    </div>
  );
}
