import React from 'react';
import type { Metadata } from 'next';
import { buildSeoMetadata } from '@/app/seo';

export const metadata: Metadata = buildSeoMetadata({
  title: 'Categories | Nails Supply',
  description:
    'Browse professional nail supplies, gel polish, nail tools, and salon products available across the UK.',
  alternates: {
    canonical: '/product-category',
  },
});

export default function ProductLayout({ children }: { children: React.ReactNode }) {
  return <div className="min-h-screen bg-transparent">{children}</div>;
}
