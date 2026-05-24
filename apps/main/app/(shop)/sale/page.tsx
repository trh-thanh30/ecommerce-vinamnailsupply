import { buildSeoMetadata } from '@/app/seo';
import { SaleProductView } from '@/app/views';
import type { Metadata } from 'next';

export const metadata: Metadata = buildSeoMetadata({
  title: 'Sale Nail Products | Vietnam Nail Supply UK',
  description:
    'Shop discounted professional nail supplies, gel polish, tools, and salon products in the UK.',
  alternates: {
    canonical: '/sale',
  },
});

export default function SaleProductPage() {
  return <SaleProductView />;
}
