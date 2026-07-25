import JsonLd from '@/app/components/seo/JsonLd';
import { buildBreadcrumbJsonLd, buildSeoMetadata } from '@/app/seo';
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
  const breadcrumbData = buildBreadcrumbJsonLd([
    { name: 'Home', url: '/' },
    { name: 'Product Categories', url: '/product-category' },
  ]);

  return (
    <>
      <JsonLd data={breadcrumbData} />
      <ProductCategoryView />
    </>
  );
}
