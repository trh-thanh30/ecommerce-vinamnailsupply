import React from 'react';

export default function CategorySlugLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="bg-transparent min-h-screen">
      <div className="w-full">
        <main>{children}</main>
      </div>
    </div>
  );
}
