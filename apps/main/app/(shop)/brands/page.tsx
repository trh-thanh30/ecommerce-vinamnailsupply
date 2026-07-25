import JsonLd from '@/app/components/seo/JsonLd';
import { buildBreadcrumbJsonLd, buildSeoMetadata } from '@/app/seo';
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
  const breadcrumbData = buildBreadcrumbJsonLd([
    { name: 'Home', url: '/' },
    { name: 'Brands', url: '/brands' },
  ]);

  return (
    <>
      <JsonLd data={breadcrumbData} />
      <BrandListView />
    </>
  );
}
