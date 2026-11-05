import React from 'react';
import { Trash2, Star } from 'lucide-react';
import { ConfirmDialog } from '@repo/ui/confirm-dialog';

interface WishlistHeaderProps {
  itemCount: number;
  onClear: () => void;
  renderLeft?: React.ReactNode;
}

export function WishlistHeader({ itemCount, onClear, renderLeft }: WishlistHeaderProps) {
  return (
    <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 pb-10 border-b border-zinc-100 mb-10 w-full">
      <div className="space-y-2 flex-1">
        <div className="flex items-center gap-3">
          <Star className="text-primary-400 shrink-0" size={32} />
          <h1 className="text-2xl font-medium text-primary-400 tracking-tight">My Wishlist</h1>
        </div>
        <p className="text-sm text-zinc-500 font-normal">Keep track of your favorite items</p>
      </div>

      {itemCount > 0 && (
        <div className="flex items-center justify-between md:justify-end gap-3 w-full md:w-auto mt-4 md:mt-0">
          <div className="md:hidden flex-1">{renderLeft}</div>
          <ConfirmDialog
            title="Clear Wishlist"
            description={
              <span className="flex items-start gap-3 border border-primary-100 bg-primary-50/60 p-4 text-left">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-white text-primary-400 shadow-sm ring-1 ring-primary-100">
                  <Trash2 size={18} strokeWidth={1.8} />
                </span>
                <span className="min-w-0 pt-0.5 text-sm leading-relaxed text-zinc-500">
                  Remove all products from your wishlist? This action cannot be undone.
                </span>
              </span>
            }
            onConfirm={onClear}
            confirmText="Clear All"
            cancelText="Cancel"
            variant="default"
            contentClassName="w-[calc(100vw-2rem)] max-w-xl rounded-none border-primary-100 bg-white p-6 shadow-none sm:rounded-none"
            titleClassName="text-base font-medium uppercase tracking-[0.16em] text-primary-400"
            cancelClassName="h-10 rounded-none border-primary-100 bg-white px-6 text-xs font-medium uppercase tracking-[0.14em] text-zinc-600 hover:bg-primary-50 hover:text-primary-500"
            confirmClassName="h-10 rounded-none bg-primary-400 px-6 text-xs font-medium uppercase tracking-[0.14em] text-white hover:bg-primary-500"
            trigger={
              <button className="flex items-center gap-2 px-4 py-2.5 text-xs md:text-xs font-medium text-primary-400 hover:text-red-500 bg-white hover:bg-red-50 border border-primary-400 hover:border-red-100 rounded-full transition-all uppercase tracking-widest group cursor-pointer whitespace-nowrap w-fit">
                <Trash2 size={16} className="group-hover:scale-110 transition-transform" />
                <span className="hidden xs:inline">Clear Wishlist</span>
                <span className="xs:hidden">Clear</span>
              </button>
            }
          />
        </div>
      )}
    </div>
  );
}
