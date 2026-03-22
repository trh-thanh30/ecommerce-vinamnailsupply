import React from 'react';

export function WishlistSkeleton() {
  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 animate-pulse">
      <div className="h-8 w-48 bg-color-primary-500/5 rounded mb-8" />
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 md:gap-6">
        {[1, 2, 3, 4].map((i) => (
          <div key={i} className="aspect-4/5 bg-color-primary-500/5 rounded-none" />
        ))}
      </div>
    </div>
  );
}
