'use client';

import React from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { ChevronRight } from 'lucide-react';

import ProductGallery from '../../product-category/components/ProductGallery';
import ProductInfo from '../../product-category/components/ProductInfo';
import AdditionalInfo from '../../product-category/components/AdditionalInfo';
import RelatedProducts from '../../product-category/components/RelatedProducts';
import ProductSidebar from '../../product-category/components/ProductSidebar';
import { MOCK_PRODUCT } from '../../product-category/schema/product';

export default function ProductDetailView() {
  const params = useParams();
  const slug = (params?.slug as string) || '';

  // In a real app, we would fetch the product based on the slug
  // For now, we use MOCK_PRODUCT but override ID to make it dynamic
  const product = {
    ...MOCK_PRODUCT,
    id: slug || MOCK_PRODUCT.id,
    name: slug ? `${MOCK_PRODUCT.name} (Product ${slug})` : MOCK_PRODUCT.name,
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      {/* Breadcrumbs */}
      <nav className="flex items-center gap-2 text-[10px] font-bold uppercase tracking-widest text-zinc-400 mb-8">
        <Link href="/" className="hover:text-pink-500 transition-colors">
          Home
        </Link>
        <ChevronRight size={10} />
        <Link href="/product-category/gel-polish" className="hover:text-pink-500 transition-colors">
          Gel Polish
        </Link>
        <ChevronRight size={10} />
        <span className="text-zinc-900">{product.name}</span>
      </nav>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        {/* Main Content Area: Gallery & Info */}
        <div className="lg:col-span-9">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-8 items-start">
            <ProductGallery images={product.images} discount={product.discount} />
            <ProductInfo product={product} />
          </div>

          <AdditionalInfo product={product} />
        </div>

        {/* Sidebar Area */}
        <div className="hidden lg:block lg:col-span-3">
          <ProductSidebar />
        </div>
      </div>

      <RelatedProducts />
    </div>
  );
}
