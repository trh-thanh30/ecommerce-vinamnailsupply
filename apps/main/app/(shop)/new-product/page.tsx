import { buildSeoMetadata } from '@/app/seo';
import { NewProductView } from '@/app/views';
import type { Metadata } from 'next';

export const metadata: Metadata = buildSeoMetadata({
  title: 'New Nail Products | Vietnam Nail Supply UK',
  description:
    'Shop the latest professional nail supplies, gel polish, tools, and salon products in the UK.',
  alternates: {
    canonical: '/new-product',
  },
});

export default function NewProductPage() {
  return <NewProductView />;
}
