import React from 'react';
import ProductSidebar from '../components/ProductSidebar';

export default function CategorySlugLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="bg-white min-h-screen">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-8 pb-12">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Sidebar (3/12) */}
          <div className="lg:col-span-3 hidden lg:block border-r border-zinc-50 pr-8">
            <ProductSidebar />
          </div>

          {/* Main Content (9/12) */}
          <main className="lg:col-span-9">{children}</main>
        </div>
      </div>
    </div>
  );
}
