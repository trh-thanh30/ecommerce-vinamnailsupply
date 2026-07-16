import { buildSeoMetadata } from '@/app/seo';
import { BrandListView } from '@/app/views';
import type { Metadata } from 'next';

export const metadata: Metadata = buildSeoMetadata({
  title: 'Nail Product Brands | Vietnam Nail Supply UK',
  description:
    'Browse professional nail product brands, salon supplies, gel polish, nail tools, and beauty essentials in the UK.',
  alternates: {
    canonical: '/brands',
  },
});

export default function Page() {
  return <BrandListView />;
}
