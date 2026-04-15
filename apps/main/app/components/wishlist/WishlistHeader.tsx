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
          <h1 className="text-2xl font-semibold text-primary-400 tracking-tight">My Wishlist</h1>
        </div>
        <p className="text-sm text-zinc-500 font-medium">Keep track of your favorite items</p>
      </div>

      {itemCount > 0 && (
        <div className="flex items-center justify-between md:justify-end gap-3 w-full md:w-auto mt-4 md:mt-0">
          <div className="md:hidden flex-1">{renderLeft}</div>
          <ConfirmDialog
            title="Clear Wishlist"
            description="Are you sure you want to clear all items from your wishlist? This action cannot be undone."
            onConfirm={onClear}
            confirmText="Clear All"
            cancelText="Cancel"
            variant="destructive"
            trigger={
              <button className="flex items-center gap-2 px-4 py-2.5 text-xs md:text-xs font-semibold text-primary-400 hover:text-red-500 bg-white hover:bg-red-50 border border-primary-400 hover:border-red-100 rounded-full transition-all uppercase tracking-widest group cursor-pointer whitespace-nowrap w-fit">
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
