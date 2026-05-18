import { buildSeoMetadata } from '@/app/seo';
import { ProductCategoryView } from '@/app/views';
import type { Metadata } from 'next';

export const metadata: Metadata = buildSeoMetadata({
  title: 'Nail Supply Categories | Vietnam Nail Supply UK',
  description:
    'Browse nail supply categories including gel polish, nail tools, acrylic systems, and salon products.',
  alternates: {
    canonical: '/product-category',
  },
});

export default function ProductCategoryPage() {
  return <ProductCategoryView />;
}
